import {
  DynamoDBDocumentClient,
  QueryCommand,
  QueryCommandInput,
} from "@aws-sdk/lib-dynamodb";
import { z } from "zod";
import { Logger } from "../ports/providers/logger";
import { RepositoryError } from "../ports/repositories/repository-error";

export interface QueryResult<TDbItem> {
  items: TDbItem[];
  hasNextPage: boolean;
}

export abstract class DynBaseRepository {
  protected readonly tableName: string;
  protected readonly client: DynamoDBDocumentClient;
  protected readonly logger: Logger;

  constructor({
    documentClient,
    logger,
    tableName,
  }: {
    documentClient: DynamoDBDocumentClient;
    logger: Logger;
    tableName: string;
  }) {
    if (!tableName) {
      throw new RepositoryError("tableName is required");
    }

    this.tableName = tableName;
    this.client = documentClient;
    this.logger = logger;
  }

  /**
   * Unified pagination that handles both paginated and "get all" queries.
   * @param params - Query parameters
   * @param pageSize - Number of items per page (undefined = get all items)
   * @param schema - Zod schema for item hydration
   * @param accumulatedItems - Accumulator for recursive calls
   * @param readLimit - DynamoDB Limit of this call: items to read before the filter (default: pageSize)
   */
  protected async paginateQuery<TDbItem>({
    params,
    pageSize,
    schema,
    accumulatedItems = [],
    readLimit = pageSize,
  }: {
    params: QueryCommandInput;
    pageSize?: number;
    schema: z.ZodType<TDbItem>;
    accumulatedItems?: TDbItem[];
    readLimit?: number;
  }): Promise<QueryResult<TDbItem>> {
    const queryParams = readLimit ? { ...params, Limit: readLimit } : params;

    const command = new QueryCommand(queryParams);
    const result = await this.client.send(command);
    const newItems = (result.Items || []).map((item) =>
      this.hydrate(schema, item),
    );

    const newAccumulatedItems = [...accumulatedItems, ...newItems];

    const hasMoreInDb = Boolean(result.LastEvaluatedKey);

    const shouldContinue =
      hasMoreInDb && (!pageSize || newAccumulatedItems.length < pageSize);

    if (shouldContinue) {
      return this.paginateQuery({
        params: {
          ...params,
          ExclusiveStartKey: result.LastEvaluatedKey,
        },
        pageSize,
        schema,
        accumulatedItems: newAccumulatedItems,
        // Limit counts items read before the filter is applied.
        // Doubling it lets a selective filter fill the page in few calls.
        readLimit: readLimit && readLimit * 2,
      });
    }

    if (!pageSize) {
      return {
        items: newAccumulatedItems,
        hasNextPage: false,
      };
    }

    const isCutOff = newAccumulatedItems.length > pageSize;

    return {
      items: newAccumulatedItems.slice(0, pageSize),
      hasNextPage: isCutOff || hasMoreInDb,
    };
  }

  /**
   * Validate and hydrate a database record against a Zod schema.
   */
  protected hydrate<TDbItem>(
    schema: z.ZodType<TDbItem>,
    data: unknown,
  ): TDbItem {
    return schema.parse(data);
  }
}
