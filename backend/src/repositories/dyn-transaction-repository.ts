import { ConditionalCheckFailedException } from "@aws-sdk/client-dynamodb";
import {
  GetCommand,
  PutCommand,
  QueryCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { monotonicFactory } from "ulidx";
import { z } from "zod";
import {
  Transaction,
  TransactionPattern,
  TransactionPatternType,
  TransactionType,
} from "../models/transaction";
import {
  RepositoryError,
  VersionConflictError,
} from "../ports/repositories/repository-error";
import {
  TransactionConnection,
  TransactionEdge,
  TransactionFilterInput,
  TransactionRepository,
} from "../ports/repositories/transaction-repository";
import { Id } from "../types/id";
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  MIN_PAGE_SIZE,
  PageInfo,
  PaginationInput,
} from "../types/pagination";
import { DynBaseRepository } from "./dyn-base-repository";
import {
  TransactionDbItem,
  transactionDbItemSchema,
} from "./schemas/transaction";
import { PutWriteItem, UpdateWriteItem } from "./utils/transact-write";

/**
 * Monotonic ULID factory for generating sortable identifiers
 */
const ulid = monotonicFactory();

/**
 * DynamoDB Global Secondary Index names for Transactions table
 */
const USER_DATE_INDEX = "UserDateIndex";
const USER_CREATED_AT_SORTABLE_INDEX = "UserCreatedAtSortableIndex";

/**
 * Sort key names for indexes
 */
const SORT_KEY_DATE = "date";
const SORT_KEY_CREATED_AT_SORTABLE = "createdAtSortable";

/**
 * Cursor structure for pagination
 */
interface CursorData {
  createdAtSortable: string; // ISO8601#ULID format for UserCreatedAtSortableIndex
  date: string; // YYYY-MM-DD format for UserDateIndex
  id: string; // UUID
}

/**
 * Zod schema for cursor validation
 */
const cursorDataSchema = z.object({
  createdAtSortable: z.string(),
  date: z.string(),
  id: z.string(),
});

/**
 * Query parameters for transaction filtering
 */
interface TransactionQueryParams {
  indexName: string;
  sortKeyName: string;
  keyConditionExpression: string;
  filterExpression: string;
  expressionAttributeNames: Record<string, string>;
  expressionAttributeValues: Record<string, unknown>;
}

/**
 * Cursor utilities for pagination
 */
function encodeCursor(dbItem: TransactionDbItem): string {
  const cursorData: CursorData = {
    createdAtSortable: dbItem.createdAtSortable,
    date: dbItem.date,
    id: dbItem.id,
  };
  return Buffer.from(JSON.stringify(cursorData)).toString("base64");
}

function decodeCursor(cursor: string): CursorData {
  try {
    const decoded = Buffer.from(cursor, "base64").toString("utf-8");
    const parsed = JSON.parse(decoded);
    const cursorData = cursorDataSchema.parse(parsed);
    return cursorData;
  } catch (error) {
    throw new RepositoryError("Invalid cursor format", error);
  }
}

/**
 * Transform TransactionDbItem to Transaction by omitting createdAtSortable
 */
function toTransaction(dbItem: TransactionDbItem): Transaction {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { createdAtSortable, ...data } = dbItem;
  return Transaction.fromPersistence(data);
}

// Transform Transaction to TransactionDbItem by adding createdAtSortable
function toTransactionDbItemForCreate(
  transaction: Readonly<Transaction>,
): TransactionDbItem {
  const data = transaction.toData();
  const dbItem: TransactionDbItem = {
    ...data,
    // Set createdAtSortable only on create
    // to preserve original creation order.
    createdAtSortable: buildCreatedAtSortable(transaction),
  };
  return dbItem;
}

function buildCreatedAtSortable(transaction: Readonly<Transaction>): string {
  return `${transaction.createdAt}#${ulid()}`;
}

/**
 * Builds a TransactWrite Put item for a freshly-created transaction.
 * Used by both the repository's own `create` and `DynLedgerWriter`.
 */
export function buildCreateTransactionItem(
  transaction: Readonly<Transaction>,
  tableName: string,
): PutWriteItem {
  const dbItem = toTransactionDbItemForCreate(transaction);
  return {
    Put: {
      TableName: tableName,
      Item: dbItem,
      ConditionExpression: "attribute_not_exists(id)",
    },
  };
}

/**
 * Builds a TransactWrite Update item for an existing transaction with
 * optimistic-lock condition on `version`.
 * Used by both the repository's own `update` and `DynLedgerWriter`.
 */
export function buildUpdateTransactionItem(
  transaction: Readonly<Transaction>,
  tableName: string,
): UpdateWriteItem {
  const setParts: string[] = [
    "accountId = :accountId",
    "#type = :type",
    "amount = :amount",
    "currency = :currency",
    "#date = :date",
    "isArchived = :isArchived",
    "version = :newVersion",
    "createdAt = :createdAt",
    "updatedAt = :updatedAt",
  ];
  const removeParts: string[] = [];
  const expressionAttributeNames: Record<string, string> = {
    "#type": "type",
    "#date": "date",
  };
  const expressionAttributeValues: Record<string, unknown> = {
    ":accountId": transaction.accountId,
    ":type": transaction.type,
    ":amount": transaction.amount,
    ":currency": transaction.currency,
    ":date": transaction.date,
    ":isArchived": transaction.isArchived,
    ":expectedVersion": transaction.version,
    ":newVersion": transaction.nextVersion(),
    ":createdAt": transaction.createdAt,
    ":updatedAt": transaction.updatedAt,
  };

  if (transaction.categoryId !== undefined) {
    setParts.push("categoryId = :categoryId");
    expressionAttributeValues[":categoryId"] = transaction.categoryId;
  } else {
    removeParts.push("categoryId");
  }

  if (transaction.description !== undefined) {
    setParts.push("description = :description");
    expressionAttributeValues[":description"] = transaction.description;
  } else {
    removeParts.push("description");
  }

  if (transaction.transferId !== undefined) {
    setParts.push("transferId = :transferId");
    expressionAttributeValues[":transferId"] = transaction.transferId;
  } else {
    removeParts.push("transferId");
  }

  const updateExpressionParts: string[] = [`SET ${setParts.join(", ")}`];
  if (removeParts.length > 0) {
    updateExpressionParts.push(`REMOVE ${removeParts.join(", ")}`);
  }

  return {
    Update: {
      TableName: tableName,
      Key: { userId: transaction.userId, id: transaction.id },
      UpdateExpression: updateExpressionParts.join(" "),
      ConditionExpression:
        "attribute_exists(userId) AND attribute_exists(id) AND version = :expectedVersion",
      ExpressionAttributeNames: expressionAttributeNames,
      ExpressionAttributeValues: expressionAttributeValues,
      ReturnValuesOnConditionCheckFailure: "ALL_OLD",
    },
  };
}

export class DynTransactionRepository
  extends DynBaseRepository
  implements TransactionRepository
{
  async findOneById({
    id,
    userId,
  }: {
    id: Id;
    userId: Id;
  }): Promise<Transaction | null> {
    try {
      const command = new GetCommand({
        TableName: this.tableName,
        Key: { userId, id },
      });

      const result = await this.client.send(command);

      if (!result.Item) {
        return null;
      }

      const dbItem = this.hydrate(transactionDbItemSchema, result.Item);

      // Return null if transaction is archived (soft deleted)
      if (dbItem.isArchived) {
        return null;
      }

      return toTransaction(dbItem);
    } catch (error) {
      this.logger.error("Error finding transaction by ID:", error);
      throw new RepositoryError("Failed to find transaction", error);
    }
  }

  async findManyByUserId(
    userId: Id,
    filters?: TransactionFilterInput,
  ): Promise<Transaction[]> {
    try {
      // Build query parameters (index selection, key condition, filters)
      const queryParams = this.buildQueryParams(userId, filters);

      const { items } = await this.paginateQuery({
        params: {
          TableName: this.tableName,
          IndexName: queryParams.indexName,
          KeyConditionExpression: queryParams.keyConditionExpression,
          FilterExpression: queryParams.filterExpression,
          ...(Object.keys(queryParams.expressionAttributeNames).length > 0 && {
            ExpressionAttributeNames: queryParams.expressionAttributeNames,
          }),
          ExpressionAttributeValues: queryParams.expressionAttributeValues,
          ScanIndexForward: false, // Descending order (newest first)
        },
        pageSize: undefined, // No pageSize = get all items
        schema: transactionDbItemSchema,
      });

      return items.map((dbItem) => toTransaction(dbItem));
    } catch (error) {
      this.logger.error("Error finding transactions by user ID:", error);
      throw new RepositoryError(
        "Failed to find transactions by user ID",
        error,
      );
    }
  }

  async findManyByUserIdPaginated({
    userId,
    pagination,
    filters,
  }: {
    userId: Id;
    pagination?: PaginationInput;
    filters?: TransactionFilterInput;
  }): Promise<TransactionConnection> {
    // Default pagination values
    const first = pagination?.first || DEFAULT_PAGE_SIZE;
    const after = pagination?.after;

    // Validate pagination parameters
    if (first < MIN_PAGE_SIZE || first > MAX_PAGE_SIZE) {
      throw new RepositoryError(
        `First parameter must be between ${MIN_PAGE_SIZE} and ${MAX_PAGE_SIZE}`,
      );
    }

    try {
      // Build query parameters (index selection, key condition, filters)
      const queryParams = this.buildQueryParams(userId, filters);

      // Decode cursor once if provided
      const decodedAfter = after ? decodeCursor(after) : null;

      // Execute query
      const { items: dbItems, hasNextPage } = await this.paginateQuery({
        params: {
          TableName: this.tableName,
          IndexName: queryParams.indexName,
          KeyConditionExpression: queryParams.keyConditionExpression,
          FilterExpression: queryParams.filterExpression,
          ...(Object.keys(queryParams.expressionAttributeNames).length > 0 && {
            ExpressionAttributeNames: queryParams.expressionAttributeNames,
          }),
          ExpressionAttributeValues: queryParams.expressionAttributeValues,
          ScanIndexForward: false, // Descending order (newest first)
          ...(decodedAfter && {
            ExclusiveStartKey: {
              userId: userId,
              id: decodedAfter.id,
              [queryParams.sortKeyName]:
                queryParams.sortKeyName === SORT_KEY_DATE
                  ? decodedAfter.date
                  : decodedAfter.createdAtSortable,
            },
          }),
        },
        pageSize: first,
        schema: transactionDbItemSchema,
      });

      // Create edges with cursors
      const edges: TransactionEdge[] = dbItems.map((dbItem) => ({
        node: toTransaction(dbItem),
        cursor: encodeCursor(dbItem),
      }));

      // Build page info
      const pageInfo: PageInfo = {
        hasNextPage,
        hasPreviousPage: !!after, // Has previous page if we have an after cursor
        startCursor: edges[0]?.cursor,
        endCursor: edges.at(-1)?.cursor,
      };

      return {
        edges,
        pageInfo,
      };
    } catch (error) {
      if (error instanceof RepositoryError) {
        throw error;
      }

      this.logger.error("Error finding paginated transactions:", error);
      throw new RepositoryError("Failed to find paginated transactions", error);
    }
  }

  async findManyByAccountId({
    accountId,
    userId,
  }: {
    accountId: Id;
    userId: Id;
  }): Promise<Transaction[]> {
    try {
      const { items } = await this.paginateQuery({
        params: {
          TableName: this.tableName,
          KeyConditionExpression: "userId = :userId",
          FilterExpression:
            "accountId = :accountId AND isArchived = :isArchived",
          ExpressionAttributeValues: {
            ":userId": userId,
            ":accountId": accountId,
            ":isArchived": false,
          },
        },
        pageSize: undefined, // No pageSize = get all items
        schema: transactionDbItemSchema,
      });

      return items.map((dbItem) => toTransaction(dbItem));
    } catch (error) {
      this.logger.error("Error finding transactions by account ID:", error);
      throw new RepositoryError(
        "Failed to find transactions by account",
        error,
      );
    }
  }

  async findManyByTransferId({
    transferId,
    userId,
  }: {
    transferId: Id;
    userId: Id;
  }): Promise<Transaction[]> {
    try {
      const { items } = await this.paginateQuery({
        params: {
          TableName: this.tableName,
          KeyConditionExpression: "userId = :userId",
          FilterExpression:
            "transferId = :transferId AND isArchived = :isArchived",
          ExpressionAttributeValues: {
            ":userId": userId,
            ":transferId": transferId,
            ":isArchived": false,
          },
        },
        pageSize: undefined, // No pageSize = get all items
        schema: transactionDbItemSchema,
      });

      return items.map((dbItem) => toTransaction(dbItem));
    } catch (error) {
      this.logger.error("Error finding transactions by transfer ID:", error);
      throw new RepositoryError(
        "Failed to find transactions by transfer",
        error,
      );
    }
  }

  async findManyByDescription({
    userId,
    searchText,
    limit,
  }: {
    userId: Id;
    searchText: string;
    limit: number;
  }): Promise<Transaction[]> {
    if (!Number.isInteger(limit) || limit <= 0) {
      throw new RepositoryError("Limit must be a positive integer");
    }

    // No-op optimization for empty search text
    if (!searchText) {
      return [];
    }

    try {
      // Query recent transactions by user, ordered by creation time (newest first)
      // Use DynamoDB's native contains() function for efficient server-side filtering
      const { items: transactions } = await this.paginateQuery({
        params: {
          TableName: this.tableName,
          IndexName: USER_CREATED_AT_SORTABLE_INDEX,
          KeyConditionExpression: "userId = :userId",
          FilterExpression:
            "isArchived = :isArchived AND contains(description, :searchText)",
          ExpressionAttributeValues: {
            ":userId": userId,
            ":isArchived": false,
            ":searchText": searchText,
          },
          ScanIndexForward: false, // Newest first (descending createdAtSortable order)
        },
        pageSize: limit,
        schema: transactionDbItemSchema,
      });

      return transactions.map((dbItem) => toTransaction(dbItem));
    } catch (error) {
      this.logger.error("Error searching transactions by description:", error);
      throw new RepositoryError(
        "Failed to search transactions by description",
        error,
      );
    }
  }

  async countByUserId(
    userId: Id,
    filters?: TransactionFilterInput,
  ): Promise<number> {
    try {
      const queryParams = this.buildQueryParams(userId, filters);
      let count = 0;
      let exclusiveStartKey: Record<string, unknown> | undefined;

      // Each call reads at most 1 MB, so follow LastEvaluatedKey to the end.
      do {
        const command = new QueryCommand({
          TableName: this.tableName,
          IndexName: queryParams.indexName,
          KeyConditionExpression: queryParams.keyConditionExpression,
          FilterExpression: queryParams.filterExpression,
          ...(Object.keys(queryParams.expressionAttributeNames).length > 0 && {
            ExpressionAttributeNames: queryParams.expressionAttributeNames,
          }),
          ExpressionAttributeValues: queryParams.expressionAttributeValues,
          Select: "COUNT",
          ExclusiveStartKey: exclusiveStartKey,
        });

        const result = await this.client.send(command);
        count += result.Count || 0;
        exclusiveStartKey = result.LastEvaluatedKey;
      } while (exclusiveStartKey);

      return count;
    } catch (error) {
      this.logger.error("Error counting transactions:", error);
      throw new RepositoryError("Failed to count transactions", error);
    }
  }

  async create(transaction: Readonly<Transaction>): Promise<void> {
    try {
      const { Put } = buildCreateTransactionItem(transaction, this.tableName);
      const command = new PutCommand(Put);

      await this.client.send(command);
    } catch (error) {
      if (error instanceof ConditionalCheckFailedException) {
        throw new RepositoryError("Transaction with this ID already exists");
      }

      this.logger.error("Error creating transaction:", error);
      throw new RepositoryError("Failed to create transaction", error);
    }
  }

  async update(transaction: Readonly<Transaction>): Promise<Transaction> {
    const { Update } = buildUpdateTransactionItem(transaction, this.tableName);

    try {
      const command = new UpdateCommand(Update);
      await this.client.send(command);
      return transaction.bumpVersion();
    } catch (error) {
      if (error instanceof ConditionalCheckFailedException) {
        // ReturnValuesOnConditionCheckFailure returns the pre-write row.
        // Present = version mismatch. Absent = row missing.
        if (error.Item) {
          throw new VersionConflictError(error);
        }

        throw new RepositoryError("Transaction not found", error);
      }

      throw new RepositoryError("Failed to update transaction", error);
    }
  }

  async hasTransactionsForAccount({
    accountId,
    userId,
  }: {
    accountId: Id;
    userId: Id;
  }): Promise<boolean> {
    try {
      const command = new QueryCommand({
        TableName: this.tableName,
        KeyConditionExpression: "userId = :userId",
        FilterExpression: "accountId = :accountId AND isArchived = :isArchived",
        ExpressionAttributeValues: {
          ":userId": userId,
          ":accountId": accountId,
          ":isArchived": false,
        },
        Select: "COUNT",
      });

      const result = await this.client.send(command);
      return (result.Count || 0) > 0;
    } catch (error) {
      this.logger.error("Error checking transactions for account:", error);
      throw new RepositoryError(
        "Failed to check transactions for account",
        error,
      );
    }
  }

  async hasTransactionsForCategory({
    categoryId,
    userId,
  }: {
    categoryId: Id;
    userId: Id;
  }): Promise<boolean> {
    try {
      let exclusiveStartKey: Record<string, unknown> | undefined;

      // The filter applies after each page is read,
      // so a page without a match does not prove there is no match
      do {
        const command = new QueryCommand({
          TableName: this.tableName,
          KeyConditionExpression: "userId = :userId",
          FilterExpression:
            "categoryId = :categoryId AND isArchived = :isArchived",
          ExpressionAttributeValues: {
            ":userId": userId,
            ":categoryId": categoryId,
            ":isArchived": false,
          },
          Select: "COUNT",
          ExclusiveStartKey: exclusiveStartKey,
        });

        const result = await this.client.send(command);

        if ((result.Count || 0) > 0) {
          return true;
        }

        exclusiveStartKey = result.LastEvaluatedKey;
      } while (exclusiveStartKey);

      return false;
    } catch (error) {
      this.logger.error("Error checking transactions for category:", error);
      throw new RepositoryError(
        "Failed to check transactions for category",
        error,
      );
    }
  }

  async detectPatterns({
    userId,
    type,
    limit,
    sampleSize,
  }: {
    userId: Id;
    type: TransactionPatternType;
    limit: number;
    sampleSize: number;
  }): Promise<TransactionPattern[]> {
    if (!Number.isInteger(limit) || limit <= 0) {
      throw new RepositoryError("Limit must be a positive integer");
    }

    if (!Number.isInteger(sampleSize) || sampleSize <= 0) {
      throw new RepositoryError("Sample size must be a positive integer");
    }

    try {
      // Query up to sampleSize transactions of the specified type, ordered by creation time (newest first)
      const { items } = await this.paginateQuery({
        params: {
          TableName: this.tableName,
          IndexName: USER_CREATED_AT_SORTABLE_INDEX,
          KeyConditionExpression: "userId = :userId",
          FilterExpression: "#type = :type AND isArchived = :isArchived",
          ExpressionAttributeNames: {
            "#type": "type",
          },
          ExpressionAttributeValues: {
            ":userId": userId,
            ":type": type,
            ":isArchived": false,
          },
          ScanIndexForward: false, // Newest first
        },
        pageSize: sampleSize, // Limit to sampleSize transactions
        schema: transactionDbItemSchema,
      });

      // Filter transactions that have both accountId and categoryId
      const dbItemsWithCategory = items.filter(
        (dbItem): dbItem is TransactionDbItem & { categoryId: Id } =>
          !!dbItem.accountId && !!dbItem.categoryId,
      );

      // Group by account+category combination and count occurrences
      const patternCounts = new Map<
        string,
        { accountId: Id; categoryId: Id; usageCount: number }
      >();

      for (const dbItem of dbItemsWithCategory) {
        const key = `${dbItem.accountId}:${dbItem.categoryId}`;
        const existing = patternCounts.get(key);

        if (existing) {
          existing.usageCount++;
        } else {
          patternCounts.set(key, {
            accountId: dbItem.accountId,
            categoryId: dbItem.categoryId,
            usageCount: 1,
          });
        }
      }

      // Convert to array, sort by usage count (descending), and return top N patterns without exposing count
      const patterns = Array.from(patternCounts.values())
        .sort((a, b) => {
          // Sort by usage count descending
          if (b.usageCount !== a.usageCount) {
            return b.usageCount - a.usageCount;
          }
          // Tie-breaker: sort by accountId then categoryId for deterministic results
          if (a.accountId !== b.accountId) {
            return a.accountId.localeCompare(b.accountId);
          }
          return a.categoryId.localeCompare(b.categoryId);
        })
        .slice(0, limit) // Return top N patterns based on limit parameter
        .map((pattern) => ({
          accountId: pattern.accountId,
          categoryId: pattern.categoryId,
        })); // Strip out usageCount from returned patterns

      return patterns;
    } catch (error) {
      if (error instanceof RepositoryError) {
        throw error;
      }

      this.logger.error("Error getting account category patterns:", error);
      throw new RepositoryError(
        "Failed to get account category patterns",
        error,
      );
    }
  }

  /**
   * Build query parameters for transaction filtering
   * Returns index name, key condition, filter expression, and merged attribute names/values
   */
  private buildQueryParams(
    userId: Id,
    filters?: TransactionFilterInput,
  ): TransactionQueryParams {
    // Select index: use UserDateIndex when date filters present, else UserCreatedAtSortableIndex
    const useUserDateIndex = !!(filters?.dateAfter || filters?.dateBefore);
    const indexName = useUserDateIndex
      ? USER_DATE_INDEX
      : USER_CREATED_AT_SORTABLE_INDEX;
    const sortKeyName = useUserDateIndex
      ? SORT_KEY_DATE
      : SORT_KEY_CREATED_AT_SORTABLE;

    // Build key condition expression
    let keyConditionExpression = "userId = :userId";
    const keyAttributeValues: Record<string, unknown> = { ":userId": userId };
    const keyAttributeNames: Record<string, string> = {};

    // Add date range to key condition if using UserDateIndex
    if (useUserDateIndex) {
      if (filters?.dateAfter && filters.dateBefore) {
        keyConditionExpression +=
          " AND #date BETWEEN :dateAfter AND :dateBefore";
        keyAttributeValues[":dateAfter"] = filters.dateAfter;
        keyAttributeValues[":dateBefore"] = filters.dateBefore;
        keyAttributeNames["#date"] = "date";
      } else if (filters?.dateAfter) {
        keyConditionExpression += " AND #date >= :dateAfter";
        keyAttributeValues[":dateAfter"] = filters.dateAfter;
        keyAttributeNames["#date"] = "date";
      } else if (filters?.dateBefore) {
        keyConditionExpression += " AND #date <= :dateBefore";
        keyAttributeValues[":dateBefore"] = filters.dateBefore;
        keyAttributeNames["#date"] = "date";
      }
    }

    // Build filter expression conditions
    const filterConditions: string[] = ["isArchived = :isArchived"];
    const filterAttributeNames: Record<string, string> = {};
    const filterAttributeValues: Record<string, unknown> = {
      ":isArchived": false,
    };

    // Account filter (IN condition for multi-select)
    if (filters?.accountIds && filters.accountIds.length > 0) {
      const placeholders = filters.accountIds
        .map((_: string, index: number) => `:accountId${index}`)
        .join(", ");
      filterConditions.push(`accountId IN (${placeholders})`);
      filters.accountIds.forEach((id: Id, index: number) => {
        filterAttributeValues[`:accountId${index}`] = id;
      });
    }

    // Category filter (IN condition + optional uncategorized)
    if (filters?.categoryIds && filters.categoryIds.length > 0) {
      const placeholders = filters.categoryIds
        .map((_: string, index: number) => `:categoryId${index}`)
        .join(", ");
      const categoryCondition = `categoryId IN (${placeholders})`;

      if (filters.includeUncategorized) {
        // Include categories OR uncategorized (handles both undefined and null)
        filterConditions.push(
          `(${categoryCondition} OR attribute_not_exists(categoryId) OR categoryId = :nullCategory)`,
        );
        filterAttributeValues[":nullCategory"] = null;
      } else {
        filterConditions.push(categoryCondition);
      }

      filters.categoryIds.forEach((id: Id, index: number) => {
        filterAttributeValues[`:categoryId${index}`] = id;
      });
    } else if (filters?.includeUncategorized) {
      // Only uncategorized (no specific categories selected)
      // Handles both cases: attribute missing (undefined) or explicitly null
      filterConditions.push(
        "(attribute_not_exists(categoryId) OR categoryId = :nullCategory)",
      );
      filterAttributeValues[":nullCategory"] = null;
    }

    // Currency filter (IN condition for multi-select)
    if (filters?.currencies && filters.currencies.length > 0) {
      const placeholders = filters.currencies
        .map((_: string, index: number) => `:currency${index}`)
        .join(", ");
      filterConditions.push(`currency IN (${placeholders})`);
      filters.currencies.forEach((currency: string, index: number) => {
        filterAttributeValues[`:currency${index}`] = currency;
      });
    }

    // Type filter (IN condition for multi-select)
    if (filters?.types && filters.types.length > 0) {
      filterAttributeNames["#type"] = "type"; // Reserved word, use attribute name
      const placeholders = filters.types
        .map((_: TransactionType, index: number) => `:type${index}`)
        .join(", ");
      filterConditions.push(`#type IN (${placeholders})`);
      filters.types.forEach((type: TransactionType, index: number) => {
        filterAttributeValues[`:type${index}`] = type;
      });
    }

    // Merge attribute names and values from key condition and filter expression
    const expressionAttributeNames = {
      ...keyAttributeNames,
      ...filterAttributeNames,
    };
    const expressionAttributeValues = {
      ...keyAttributeValues,
      ...filterAttributeValues,
    };

    return {
      indexName,
      sortKeyName,
      keyConditionExpression,
      filterExpression: filterConditions.join(" AND "),
      expressionAttributeNames,
      expressionAttributeValues,
    };
  }
}
