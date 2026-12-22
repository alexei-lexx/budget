import {
  DynamoDBDocumentClient,
  GetCommand,
  PutCommand,
  UpdateCommand,
} from "@aws-sdk/lib-dynamodb";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { Transaction, TransactionType } from "../models/transaction";
import { VersionConflictError } from "../ports/repositories/repository-error";
import { fakeAccount } from "../test-utils/models/account-fakes";
import { fakeCategory } from "../test-utils/models/category-fakes";
import {
  fakeExpense,
  fakeIncome,
  fakeRefund,
  fakeTransaction,
  fakeTransferIn,
  fakeTransferOut,
} from "../test-utils/models/transaction-fakes";
import { createMockLogger } from "../test-utils/providers/logger-mocks";
import { toDateString } from "../types/date-string";
import { generateId, toId } from "../types/id";
import { createDynamoDBClient } from "../utils/dynamodb-client";
import { truncateTable } from "../utils/dynamodb-helpers";
import { requireEnv } from "../utils/require-env";
import { DynTransactionRepository } from "./dyn-transaction-repository";

describe("DynTransactionRepository", () => {
  let repository: DynTransactionRepository;
  const tableName = requireEnv("TRANSACTIONS_TABLE_NAME");
  const client = DynamoDBDocumentClient.from(createDynamoDBClient());

  beforeAll(async () => {
    // Create repository instance
    repository = new DynTransactionRepository({
      documentClient: client,
      logger: createMockLogger(),
      tableName,
    });
  });

  beforeEach(async () => {
    // Truncate transactions table before each test
    await truncateTable({
      client,
      tableName,
      keySchema: {
        partitionKey: "userId",
        sortKey: "id",
      },
    });
  });

  describe("findManyByUserId", () => {
    // Happy path

    it("returns non-archived transactions for user", async () => {
      // Arrange
      const userId = generateId();

      // Active transactions for user
      const active1 = fakeTransaction({ userId });
      await repository.create(active1);
      const active2 = fakeTransaction({ userId });
      await repository.create(active2);

      // Archived transaction for user
      const archived = fakeTransaction({ userId, isArchived: true });
      await repository.create(archived);

      // Transaction belonging to another user
      await repository.create(fakeTransaction({ userId: generateId() }));

      // Act
      const result = await repository.findManyByUserId(userId);

      // Assert
      expect(result).toHaveLength(2);
      expect(result).toContainEqual(active1);
      expect(result).toContainEqual(active2);
    });

    it("returns empty array when no transactions exist", async () => {
      // Arrange
      const userId = generateId();

      // Act
      const result = await repository.findManyByUserId(userId);

      // Assert
      expect(result).toHaveLength(0);
    });

    it("returns only transactions in requested currency", async () => {
      // Arrange
      const userId = generateId();

      // Transactions in requested currency
      const euro1 = fakeTransaction({ userId, currency: "EUR" });
      await repository.create(euro1);
      const euro2 = fakeTransaction({ userId, currency: "EUR" });
      await repository.create(euro2);

      // Transaction in another currency
      await repository.create(fakeTransaction({ userId, currency: "USD" }));

      // Act
      const result = await repository.findManyByUserId(userId, {
        currencies: ["EUR"],
      });

      // Assert
      expect(result).toHaveLength(2);
      expect(result).toContainEqual(euro1);
      expect(result).toContainEqual(euro2);
    });

    it("returns transactions in every currency when currencies filter is omitted", async () => {
      // Arrange
      const userId = generateId();

      const euro = fakeTransaction({ userId, currency: "EUR" });
      await repository.create(euro);
      const dollar = fakeTransaction({ userId, currency: "USD" });
      await repository.create(dollar);

      // Act
      const result = await repository.findManyByUserId(userId);

      // Assert
      expect(result).toHaveLength(2);
      expect(result).toContainEqual(euro);
      expect(result).toContainEqual(dollar);
    });
  });

  describe("findManyByUserIdPaginated", () => {
    // Happy path

    it("returns transactions for user without filters", async () => {
      // Arrange
      const userId = generateId();

      // Transactions for user
      const transaction1 = fakeTransaction({ userId });
      await repository.create(transaction1);
      const transaction2 = fakeTransaction({ userId });
      await repository.create(transaction2);

      // Transaction for another user
      await repository.create(fakeTransaction({ userId: generateId() }));

      // Act
      const result = await repository.findManyByUserIdPaginated({ userId });

      // Assert
      expect(result.edges).toHaveLength(2);
      expect(result.edges.map((edge) => edge.node)).toEqual(
        expect.arrayContaining([transaction1, transaction2]),
      );
    });

    describe("when filtering by account", () => {
      it("filters transactions by single account ID", async () => {
        // Arrange
        const userId = generateId();
        const account1 = generateId();
        const account2 = generateId();

        // Create transactions for different accounts
        await repository.create(
          fakeTransaction({ userId, accountId: account1 }),
        );
        await repository.create(
          fakeTransaction({ userId, accountId: account2 }),
        );
        await repository.create(
          fakeTransaction({ userId, accountId: account1 }),
        );

        // Act
        const result = await repository.findManyByUserIdPaginated({
          userId,
          filters: {
            accountIds: [account1],
          },
        });

        // Assert
        expect(result.edges).toHaveLength(2);
        result.edges.forEach((edge) => {
          expect(edge.node.accountId).toBe(account1);
        });
      });

      it("filters transactions by multiple account IDs", async () => {
        // Arrange
        const userId = generateId();
        const account1 = generateId();
        const account2 = generateId();
        const account3 = generateId();

        // Create transactions for three different accounts
        await repository.create(
          fakeTransaction({ userId, accountId: account1 }),
        );
        await repository.create(
          fakeTransaction({ userId, accountId: account2 }),
        );
        await repository.create(
          fakeTransaction({ userId, accountId: account3 }),
        );
        await repository.create(
          fakeTransaction({ userId, accountId: account1 }),
        );

        // Act
        const result = await repository.findManyByUserIdPaginated({
          userId,
          filters: {
            accountIds: [account1, account2],
          },
        });

        // Assert
        expect(result.edges).toHaveLength(3);
        const accountIds = result.edges.map((edge) => edge.node.accountId);
        expect(accountIds).toEqual(
          expect.arrayContaining([account1, account1, account2]),
        );
      });

      it("returns empty results when filtering by non-existent account ID", async () => {
        // Arrange
        const userId = generateId();
        const account1 = generateId();
        const nonExistentAccount = generateId();

        await repository.create(
          fakeTransaction({ userId, accountId: account1 }),
        );

        // Act
        const result = await repository.findManyByUserIdPaginated({
          userId,
          filters: {
            accountIds: [nonExistentAccount],
          },
        });

        // Assert
        expect(result.edges).toHaveLength(0);
      });
    });

    describe("when filtering by category", () => {
      it("filters transactions by single category ID", async () => {
        // Arrange
        const userId = generateId();
        const accountId = generateId();
        const category1 = generateId();
        const category2 = generateId();

        // Create transactions for different categories
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            categoryId: category1,
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            categoryId: category2,
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            categoryId: category1,
          }),
        );

        // Act
        const result = await repository.findManyByUserIdPaginated({
          userId,
          filters: {
            categoryIds: [category1],
          },
        });

        // Assert
        expect(result.edges).toHaveLength(2);
        result.edges.forEach((edge) => {
          expect(edge.node.categoryId).toBe(category1);
        });
      });

      it("filters transactions by multiple category IDs", async () => {
        // Arrange
        const userId = generateId();
        const accountId = generateId();
        const category1 = generateId();
        const category2 = generateId();
        const category3 = generateId();

        // Create transactions for three different categories
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            categoryId: category1,
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            categoryId: category2,
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            categoryId: category3,
          }),
        );

        // Act
        const result = await repository.findManyByUserIdPaginated({
          userId,
          filters: {
            categoryIds: [category1, category2],
          },
        });

        // Assert
        expect(result.edges).toHaveLength(2);
        const categoryIds = result.edges.map((edge) => edge.node.categoryId);
        expect(categoryIds).toEqual(
          expect.arrayContaining([category1, category2]),
        );
      });

      it("includes only uncategorized transactions when includeUncategorized is true and no categoryIds", async () => {
        // Arrange
        const userId = generateId();
        const accountId = generateId();
        const category1 = generateId();

        // Create transactions: some with categories, some without
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            categoryId: category1,
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            categoryId: undefined,
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            categoryId: undefined,
          }),
        );

        // Act
        const result = await repository.findManyByUserIdPaginated({
          userId,
          filters: {
            includeUncategorized: true,
          },
        });

        // Assert
        expect(result.edges).toHaveLength(2);
        result.edges.forEach((edge) => {
          expect(edge.node.categoryId).toBeUndefined();
        });
      });

      it("includes both categorized and uncategorized transactions when both filters are provided", async () => {
        // Arrange
        const userId = generateId();
        const accountId = generateId();
        const category1 = generateId();
        const category2 = generateId();

        // Create transactions: some with category1, some with category2, some uncategorized
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            categoryId: category1,
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            categoryId: category2,
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            categoryId: undefined,
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            categoryId: category1,
          }),
        );

        // Act
        const result = await repository.findManyByUserIdPaginated({
          userId,
          filters: {
            categoryIds: [category1],
            includeUncategorized: true,
          },
        });

        // Assert
        expect(result.edges).toHaveLength(3);
        const categoryIds = result.edges.map((edge) => edge.node.categoryId);
        expect(categoryIds.filter((id) => id === category1)).toHaveLength(2);
        expect(categoryIds.filter((id) => id === undefined)).toHaveLength(1);
      });

      it("returns empty results when filtering by non-existent category ID", async () => {
        // Arrange
        const userId = generateId();
        const accountId = generateId();
        const category1 = generateId();
        const nonExistentCategory = generateId();

        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            categoryId: category1,
          }),
        );

        // Act
        const result = await repository.findManyByUserIdPaginated({
          userId,
          filters: {
            categoryIds: [nonExistentCategory],
          },
        });

        // Assert
        expect(result.edges).toHaveLength(0);
      });
    });

    describe("when filtering by date", () => {
      it("filters transactions by dateAfter (inclusive)", async () => {
        // Arrange
        const userId = generateId();
        const accountId = generateId();

        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            date: toDateString("2024-01-10"),
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            date: toDateString("2024-01-15"),
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            date: toDateString("2024-01-20"),
          }),
        );

        // Act
        const result = await repository.findManyByUserIdPaginated({
          userId,
          filters: {
            dateAfter: toDateString("2024-01-15"),
          },
        });

        // Assert
        expect(result.edges).toHaveLength(2);
        const dates = result.edges.map((edge) => edge.node.date).sort();
        expect(dates).toEqual(["2024-01-15", "2024-01-20"]);
      });

      it("filters transactions by dateBefore (inclusive)", async () => {
        // Arrange
        const userId = generateId();
        const accountId = generateId();

        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            date: toDateString("2024-01-10"),
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            date: toDateString("2024-01-20"),
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            date: toDateString("2024-01-25"),
          }),
        );

        // Act
        const result = await repository.findManyByUserIdPaginated({
          userId,
          filters: {
            dateBefore: toDateString("2024-01-20"),
          },
        });

        // Assert
        expect(result.edges).toHaveLength(2);
        const dates = result.edges.map((edge) => edge.node.date).sort();
        expect(dates).toEqual(["2024-01-10", "2024-01-20"]);
      });

      it("filters transactions by date range (both boundaries inclusive)", async () => {
        // Arrange
        const userId = generateId();
        const accountId = generateId();

        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            date: toDateString("2024-01-05"),
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            date: toDateString("2024-01-10"),
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            date: toDateString("2024-01-15"),
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            date: toDateString("2024-01-20"),
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            date: toDateString("2024-01-25"),
          }),
        );

        // Act
        const result = await repository.findManyByUserIdPaginated({
          userId,
          filters: {
            dateAfter: toDateString("2024-01-10"),
            dateBefore: toDateString("2024-01-20"),
          },
        });

        // Assert
        expect(result.edges).toHaveLength(3);
        const dates = result.edges.map((edge) => edge.node.date).sort();
        expect(dates).toEqual(["2024-01-10", "2024-01-15", "2024-01-20"]);
      });

      it("throws when dateAfter > dateBefore (DynamoDB constraint)", async () => {
        // Arrange
        // DynamoDB BETWEEN operator requires lower bound <= upper bound;
        // when violated, DynamoDB throws ValidationException
        const userId = generateId();
        const accountId = generateId();

        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            date: toDateString("2024-01-01"),
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            date: toDateString("2024-06-15"),
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId,
            date: toDateString("2024-12-31"),
          }),
        );

        // Act & Assert
        await expect(
          repository.findManyByUserIdPaginated({
            userId,
            filters: {
              dateAfter: toDateString("2024-12-31"),
              dateBefore: toDateString("2024-01-01"),
            },
          }),
        ).rejects.toThrow();
      });
    });

    it("filters transactions by single type", async () => {
      // Arrange
      const userId = generateId();
      const accountId = generateId();

      await repository.create(
        fakeIncome({
          userId,
          accountId,
        }),
      );
      await repository.create(
        fakeExpense({
          userId,
          accountId,
        }),
      );
      await repository.create(
        fakeIncome({
          userId,
          accountId,
        }),
      );

      // Act
      const result = await repository.findManyByUserIdPaginated({
        userId,
        filters: {
          types: ["INCOME"],
        },
      });

      // Assert
      expect(result.edges).toHaveLength(2);
      result.edges.forEach((edge) => {
        expect(edge.node.type).toBe(TransactionType.INCOME);
      });
    });

    it("filters transactions by multiple types", async () => {
      // Arrange
      const userId = generateId();
      const accountId = generateId();

      await repository.create(
        fakeIncome({
          userId,
          accountId,
        }),
      );
      await repository.create(
        fakeExpense({
          userId,
          accountId,
        }),
      );
      await repository.create(
        fakeTransferIn({
          userId,
          accountId,
        }),
      );
      await repository.create(
        fakeTransferOut({
          userId,
          accountId,
        }),
      );

      // Act
      const result = await repository.findManyByUserIdPaginated({
        userId,
        filters: {
          types: ["INCOME", "EXPENSE"],
        },
      });

      // Assert
      expect(result.edges).toHaveLength(2);
      const types = result.edges.map((edge) => edge.node.type);
      expect(types).toEqual(
        expect.arrayContaining([
          TransactionType.INCOME,
          TransactionType.EXPENSE,
        ]),
      );
    });

    describe("when filters are combined", () => {
      it("filters by account and date range", async () => {
        // Arrange
        const userId = generateId();
        const account1 = generateId();
        const account2 = generateId();

        await repository.create(
          fakeTransaction({
            userId,
            accountId: account1,
            date: toDateString("2024-01-10"),
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId: account1,
            date: toDateString("2024-01-20"),
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId: account2,
            date: toDateString("2024-01-15"),
          }),
        );
        await repository.create(
          fakeTransaction({
            userId,
            accountId: account2,
            date: toDateString("2024-01-25"),
          }),
        );

        // Act
        const result = await repository.findManyByUserIdPaginated({
          userId,
          filters: {
            accountIds: [account1],
            dateAfter: toDateString("2024-01-12"),
            dateBefore: toDateString("2024-01-22"),
          },
        });

        // Assert
        expect(result.edges).toHaveLength(1);
        expect(result.edges[0]?.node.accountId).toBe(account1);
        expect(result.edges[0]?.node.date).toBe("2024-01-20");
      });

      it("filters by category and type", async () => {
        // Arrange
        const userId = generateId();
        const accountId = generateId();
        const category1 = generateId();
        const category2 = generateId();

        await repository.create(
          fakeIncome({
            userId,
            accountId,
            categoryId: category1,
          }),
        );
        await repository.create(
          fakeExpense({
            userId,
            accountId,
            categoryId: category1,
          }),
        );
        await repository.create(
          fakeIncome({
            userId,
            accountId,
            categoryId: category2,
          }),
        );
        await repository.create(
          fakeExpense({
            userId,
            accountId,
            categoryId: category2,
          }),
        );

        // Act
        const result = await repository.findManyByUserIdPaginated({
          userId,
          filters: {
            categoryIds: [category1],
            types: ["EXPENSE"],
          },
        });

        // Assert
        expect(result.edges).toHaveLength(1);
        expect(result.edges[0]?.node.categoryId).toBe(category1);
        expect(result.edges[0]?.node.type).toBe(TransactionType.EXPENSE);
      });

      it("filters by account, category, date range, and type", async () => {
        // Arrange
        const userId = generateId();
        const account1 = generateId();
        const account2 = generateId();
        const category1 = generateId();
        const category2 = generateId();

        await repository.create(
          fakeExpense({
            userId,
            accountId: account1,
            categoryId: category1,
            date: toDateString("2024-01-15"),
          }),
        );
        await repository.create(
          fakeExpense({
            userId,
            accountId: account1,
            categoryId: category1,
            date: toDateString("2024-01-20"),
          }),
        );
        await repository.create(
          fakeExpense({
            userId,
            accountId: account1,
            categoryId: category2,
            date: toDateString("2024-01-20"),
          }),
        );
        await repository.create(
          fakeExpense({
            userId,
            accountId: account2,
            categoryId: category1,
            date: toDateString("2024-01-20"),
          }),
        );
        await repository.create(
          fakeIncome({
            userId,
            accountId: account1,
            categoryId: category1,
            date: toDateString("2024-01-20"),
          }),
        );
        await repository.create(
          fakeExpense({
            userId,
            accountId: account1,
            categoryId: category1,
            date: toDateString("2024-01-25"),
          }),
        );

        // Act
        const result = await repository.findManyByUserIdPaginated({
          userId,
          filters: {
            accountIds: [account1],
            categoryIds: [category1],
            dateAfter: toDateString("2024-01-18"),
            dateBefore: toDateString("2024-01-22"),
            types: ["EXPENSE"],
          },
        });

        // Assert
        expect(result.edges).toHaveLength(1);
        expect(result.edges[0]?.node.accountId).toBe(account1);
        expect(result.edges[0]?.node.categoryId).toBe(category1);
        expect(result.edges[0]?.node.date).toBe("2024-01-20");
        expect(result.edges[0]?.node.type).toBe(TransactionType.EXPENSE);
      });
    });

    it("paginates over date-filtered results without duplicates or missing items", async () => {
      // See detailed explanation of issue:
      // https://github.com/alexei-lexx/budget/issues/36

      // Arrange
      const userId = generateId();
      const accountId = generateId();

      const transactions = [
        fakeTransaction({
          userId,
          accountId,
          date: toDateString("2024-01-20"),
        }),
        fakeTransaction({
          userId,
          accountId,
          date: toDateString("2024-01-19"),
        }),
        fakeTransaction({
          userId,
          accountId,
          date: toDateString("2024-01-18"),
        }),
        fakeTransaction({
          userId,
          accountId,
          date: toDateString("2024-01-17"),
        }),
        fakeTransaction({
          userId,
          accountId,
          date: toDateString("2024-01-16"),
        }),
        fakeTransaction({
          userId,
          accountId,
          date: toDateString("2024-01-15"),
        }),
      ];
      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const page1 = await repository.findManyByUserIdPaginated({
        userId,
        pagination: { first: 3 },
        filters: {
          dateAfter: toDateString("2024-01-01"),
          dateBefore: toDateString("2024-01-31"),
        },
      });

      // Assert
      expect(page1.edges).toHaveLength(3);
      expect(page1.pageInfo.hasNextPage).toBe(true);
      expect(page1.pageInfo.endCursor).toBeDefined();

      // Act
      const page2 = await repository.findManyByUserIdPaginated({
        userId,
        pagination: { first: 3, after: page1.pageInfo.endCursor },
        filters: {
          dateAfter: toDateString("2024-01-01"),
          dateBefore: toDateString("2024-01-31"),
        },
      });

      // Assert
      expect(page2.edges).toHaveLength(3);
      // hasNextPage may be true due to DynamoDB returning LastEvaluatedKey when Limit is reached;
      // acceptable as long as there are no duplicates or missing items

      // No duplicates between pages
      const page1Ids = page1.edges.map((edge) => edge.node.id);
      const page2Ids = page2.edges.map((edge) => edge.node.id);
      const duplicates = page1Ids.filter((id) => page2Ids.includes(id));
      expect(duplicates).toHaveLength(0);

      // All transactions are present (no missing items)
      const allPagedIds = [...page1Ids, ...page2Ids];
      const expectedIds = transactions.map((transaction) => transaction.id);
      expect(allPagedIds.sort()).toEqual(expectedIds.sort());

      // Correct ordering (newest first: 2024-01-20 -> 2024-01-15)
      expect(page1.edges[0]?.node.date).toBe("2024-01-20");
      expect(page1.edges[1]?.node.date).toBe("2024-01-19");
      expect(page1.edges[2]?.node.date).toBe("2024-01-18");
      expect(page2.edges[0]?.node.date).toBe("2024-01-17");
      expect(page2.edges[1]?.node.date).toBe("2024-01-16");
      expect(page2.edges[2]?.node.date).toBe("2024-01-15");
    });

    it("returns items dropped from full page on next page", async () => {
      // Arrange
      const userId = generateId();
      const matchingAccountId = generateId();
      const otherAccountId = generateId();

      // Transactions of other account separate matches into groups of 1, 3, and 1.
      const accountIdsByDate: [string, string][] = [
        ["2024-01-20", matchingAccountId],
        ["2024-01-19", otherAccountId],
        ["2024-01-18", otherAccountId],
        ["2024-01-17", matchingAccountId],
        ["2024-01-16", matchingAccountId],
        ["2024-01-15", matchingAccountId],
        ["2024-01-14", otherAccountId],
        ["2024-01-13", otherAccountId],
        ["2024-01-12", matchingAccountId],
        ["2024-01-11", otherAccountId],
      ];
      const transactions = accountIdsByDate.map(([date, accountId]) =>
        fakeTransaction({
          userId,
          accountId: toId(accountId),
          date: toDateString(date),
        }),
      );
      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      const filters = {
        accountIds: [matchingAccountId],
        dateAfter: toDateString("2024-01-01"),
        dateBefore: toDateString("2024-01-31"),
      };

      // Act
      const pages = [];
      let after: string | undefined;
      do {
        const page = await repository.findManyByUserIdPaginated({
          userId,
          pagination: { first: 2, after },
          filters,
        });
        pages.push(page);
        after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : undefined;
      } while (after);

      // Assert
      expect(pages[0]?.edges).toHaveLength(2);
      expect(pages[0]?.pageInfo.hasNextPage).toBe(true);

      const pagedDates = pages.flatMap((page) =>
        page.edges.map((edge) => edge.node.date),
      );
      expect(pagedDates).toEqual([
        "2024-01-20",
        "2024-01-17",
        "2024-01-16",
        "2024-01-15",
        "2024-01-12",
      ]);
    });

    it("returns items dropped from full page on next page when they have same date as last item", async () => {
      // Arrange
      const userId = generateId();
      const matchingAccountId = generateId();
      const otherAccountId = generateId();

      // Three matches on same date follow newest match,
      // so first page ends among them.
      const accountIdsByDate: [string, string][] = [
        ["2024-01-20", matchingAccountId],
        ["2024-01-19", otherAccountId],
        ["2024-01-18", matchingAccountId],
        ["2024-01-18", matchingAccountId],
        ["2024-01-18", matchingAccountId],
        ["2024-01-17", otherAccountId],
        ["2024-01-16", matchingAccountId],
      ];
      const transactions = accountIdsByDate.map(([date, accountId]) =>
        fakeTransaction({
          userId,
          accountId: toId(accountId),
          date: toDateString(date),
        }),
      );
      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      const filters = {
        accountIds: [matchingAccountId],
        dateAfter: toDateString("2024-01-01"),
        dateBefore: toDateString("2024-01-31"),
      };

      // Act
      const pages = [];
      let after: string | undefined;
      do {
        const page = await repository.findManyByUserIdPaginated({
          userId,
          pagination: { first: 2, after },
          filters,
        });
        pages.push(page);
        after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : undefined;
      } while (after);

      // Assert
      expect(pages[0]?.edges.map((edge) => edge.node.date)).toEqual([
        "2024-01-20",
        "2024-01-18",
      ]);

      // Order of items with same date is not defined.
      const pagedIds = pages.flatMap((page) =>
        page.edges.map((edge) => edge.node.id),
      );
      const matchingIds = transactions
        .filter((transaction) => transaction.accountId === matchingAccountId)
        .map((transaction) => transaction.id);
      expect(pagedIds).toHaveLength(matchingIds.length);
      expect(pagedIds).toEqual(expect.arrayContaining(matchingIds));
    });

    it("paginates without date filters using UserCreatedAtIndex", async () => {
      // Arrange
      const userId = generateId();
      const accountId = generateId();

      const transactions = [
        fakeTransaction({
          userId,
          accountId,
          date: toDateString("2024-01-20"),
        }),
        fakeTransaction({
          userId,
          accountId,
          date: toDateString("2024-01-19"),
        }),
        fakeTransaction({
          userId,
          accountId,
          date: toDateString("2024-01-18"),
        }),
        fakeTransaction({
          userId,
          accountId,
          date: toDateString("2024-01-17"),
        }),
        fakeTransaction({
          userId,
          accountId,
          date: toDateString("2024-01-16"),
        }),
        fakeTransaction({
          userId,
          accountId,
          date: toDateString("2024-01-15"),
        }),
      ];
      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const page1 = await repository.findManyByUserIdPaginated({
        userId,
        pagination: { first: 3 },
        filters: {},
      });

      // Assert
      expect(page1.edges).toHaveLength(3);
      expect(page1.pageInfo.hasNextPage).toBe(true);
      expect(page1.pageInfo.endCursor).toBeDefined();

      // Act
      const page2 = await repository.findManyByUserIdPaginated({
        userId,
        pagination: { first: 3, after: page1.pageInfo.endCursor },
        filters: {},
      });

      // Assert
      expect(page2.edges).toHaveLength(3);

      // No duplicates between pages
      const page1Ids = page1.edges.map((edge) => edge.node.id);
      const page2Ids = page2.edges.map((edge) => edge.node.id);
      const duplicates = page1Ids.filter((id) => page2Ids.includes(id));
      expect(duplicates).toHaveLength(0);

      // All transactions are present (no missing items)
      const allPagedIds = [...page1Ids, ...page2Ids];
      const expectedIds = transactions.map((transaction) => transaction.id);
      expect(allPagedIds.sort()).toEqual(expectedIds.sort());
    });

    describe("when cursor is invalid", () => {
      // Validation failures

      it("throws for invalid base64 cursor format", async () => {
        // Arrange
        const userId = generateId();
        const invalidCursor = "not-valid-base64!!!";

        // Act & Assert
        await expect(
          repository.findManyByUserIdPaginated({
            userId,
            pagination: {
              first: 10,
              after: invalidCursor,
            },
          }),
        ).rejects.toThrow("Invalid cursor format");
      });

      it("throws for corrupted JSON in cursor", async () => {
        // Arrange
        const userId = generateId();
        const corruptedCursor =
          Buffer.from("{ invalid json }").toString("base64");

        // Act & Assert
        await expect(
          repository.findManyByUserIdPaginated({
            userId,
            pagination: {
              first: 10,
              after: corruptedCursor,
            },
          }),
        ).rejects.toThrow("Invalid cursor format");
      });

      it("throws when createdAtSortable field is missing from cursor", async () => {
        // Arrange
        const userId = generateId();
        const cursorWithoutCreatedAtSortable = Buffer.from(
          JSON.stringify({ date: "2024-01-20", id: "abc-123" }),
        ).toString("base64");

        // Act & Assert
        await expect(
          repository.findManyByUserIdPaginated({
            userId,
            pagination: {
              first: 10,
              after: cursorWithoutCreatedAtSortable,
            },
          }),
        ).rejects.toThrow("Invalid cursor format");
      });

      it("throws when date field is missing from cursor", async () => {
        // Arrange
        const userId = generateId();
        const cursorWithoutDate = Buffer.from(
          JSON.stringify({
            createdAtSortable: "2024-01-20T10:00:00.000Z#some-ulid",
            id: "abc-123",
          }),
        ).toString("base64");

        // Act & Assert
        await expect(
          repository.findManyByUserIdPaginated({
            userId,
            pagination: {
              first: 10,
              after: cursorWithoutDate,
            },
          }),
        ).rejects.toThrow("Invalid cursor format");
      });

      it("throws when id field is missing from cursor", async () => {
        // Arrange
        const userId = generateId();
        const cursorWithoutId = Buffer.from(
          JSON.stringify({
            createdAtSortable: "2024-01-20T10:00:00.000Z#some-ulid",
            date: "2024-01-20",
          }),
        ).toString("base64");

        // Act & Assert
        await expect(
          repository.findManyByUserIdPaginated({
            userId,
            pagination: {
              first: 10,
              after: cursorWithoutId,
            },
          }),
        ).rejects.toThrow("Invalid cursor format");
      });
    });
  });

  describe("findManyByDescription", () => {
    // Happy path

    it("returns transactions that contain search text (case-sensitive)", async () => {
      // Arrange
      const userId = generateId();
      const accountId = generateId();

      // Create transactions individually with delays to ensure proper ordering
      await repository.create(
        fakeTransaction({
          userId,
          accountId,
          description: "Grocery store",
        }),
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      await repository.create(
        fakeTransaction({
          userId,
          accountId,
          description: "Grocery shopping",
        }),
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      await repository.create(
        fakeTransaction({
          userId,
          accountId,
          description: "Gas station",
        }),
      );

      await new Promise((resolve) => setTimeout(resolve, 10));

      await repository.create(
        fakeTransaction({
          userId,
          accountId,
          description: "Restaurant meal",
        }),
      );

      // Act
      const result = await repository.findManyByDescription({
        userId,
        searchText: "Gr",
        limit: 10,
      });

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0]?.description).toBe("Grocery shopping"); // Most recent first
      expect(result[1]?.description).toBe("Grocery store");
    });

    it("is case-sensitive in matching", async () => {
      // Arrange
      const userId = generateId();
      const accountId = generateId();

      const transactions = [
        fakeTransaction({
          userId,
          accountId,
          description: "Grocery store",
        }),
        fakeTransaction({
          userId,
          accountId,
          description: "grocery shopping",
        }),
      ];

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const resultUppercase = await repository.findManyByDescription({
        userId,
        searchText: "Gr",
        limit: 10,
      });

      // Act
      const resultLowercase = await repository.findManyByDescription({
        userId,
        searchText: "gr",
        limit: 10,
      });

      // Assert
      expect(resultUppercase).toHaveLength(1);
      expect(resultUppercase[0]?.description).toBe("Grocery store");

      expect(resultLowercase).toHaveLength(1);
      expect(resultLowercase[0]?.description).toBe("grocery shopping");
    });

    it("returns results ordered by creation time (most recent first)", async () => {
      // Arrange
      const userId = generateId();
      const accountId = generateId();

      // Create transactions with delay to ensure different creation times
      const transaction1 = fakeTransaction({
        userId,
        accountId,
        description: "Store purchase 1",
      });
      await repository.create(transaction1);

      // Small delay to ensure different timestamps
      await new Promise((resolve) => setTimeout(resolve, 10));

      const transaction2 = fakeTransaction({
        userId,
        accountId,
        description: "Store purchase 2",
      });
      await repository.create(transaction2);

      // Act
      const result = await repository.findManyByDescription({
        userId,
        searchText: "Store",
        limit: 10,
      });

      // Assert
      expect(result).toHaveLength(2);
      expect(result[0]?.id).toBe(transaction2.id);
      expect(result[1]?.id).toBe(transaction1.id);
    });

    it("respects limit parameter", async () => {
      // Arrange
      const userId = generateId();
      const accountId = generateId();

      const transactions = [];
      for (let i = 1; i <= 3; i++) {
        transactions.push(
          fakeTransaction({
            userId,
            accountId,
            description: `Store transaction ${i}`,
          }),
        );
      }

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const result = await repository.findManyByDescription({
        userId,
        searchText: "Store",
        limit: 2,
      });

      // Assert
      expect(result).toHaveLength(2);
    });

    it("excludes transactions without descriptions", async () => {
      // Arrange
      const userId = generateId();
      const accountId = generateId();

      const transactions = [
        fakeTransaction({
          userId,
          accountId,
          description: "Grocery store",
        }),
        fakeTransaction({
          userId,
          accountId,
          description: undefined, // No description
        }),
      ];

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const result = await repository.findManyByDescription({
        userId,
        searchText: "store",
        limit: 10,
      });

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]?.description).toBe("Grocery store");
    });

    it("excludes archived transactions", async () => {
      // Arrange
      const userId = generateId();
      const accountId = generateId();

      const transactions = [
        fakeTransaction({
          userId,
          accountId,
          description: "Store purchase 1",
          isArchived: true,
        }),
        fakeTransaction({
          userId,
          accountId,
          description: "Store purchase 2",
        }),
      ];

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const result = await repository.findManyByDescription({
        userId,
        searchText: "Store",
        limit: 10,
      });

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]?.description).toBe("Store purchase 2");
    });

    it("isolates results by user", async () => {
      // Arrange
      const user1 = generateId();
      const user2 = generateId();
      const accountId = generateId();

      const transactions = [
        fakeTransaction({
          userId: user1,
          accountId,
          description: "User 1 store",
        }),
        fakeTransaction({
          userId: user2,
          accountId,
          description: "User 2 store",
        }),
      ];

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const user1Result = await repository.findManyByDescription({
        userId: user1,
        searchText: "store",
        limit: 10,
      });
      const user2Result = await repository.findManyByDescription({
        userId: user2,
        searchText: "store",
        limit: 10,
      });

      // Assert
      expect(user1Result).toHaveLength(1);
      expect(user1Result[0]?.description).toBe("User 1 store");
      expect(user1Result[0]?.userId).toBe(user1);

      expect(user2Result).toHaveLength(1);
      expect(user2Result[0]?.description).toBe("User 2 store");
      expect(user2Result[0]?.userId).toBe(user2);
    });

    it("returns empty array for empty search text", async () => {
      // Arrange
      const userId = generateId();

      await repository.create(
        fakeTransaction({
          userId,
          description: "Grocery store",
        }),
      );

      // Act
      const result = await repository.findManyByDescription({
        userId,
        searchText: "",
        limit: 10,
      });

      // Assert
      expect(result).toHaveLength(0);
    });

    it("returns empty array when no matches found", async () => {
      // Arrange
      const userId = generateId();
      const accountId = generateId();

      const transactions = [
        fakeTransaction({
          userId,
          accountId,
          description: "Grocery store",
        }),
      ];

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const result = await repository.findManyByDescription({
        userId,
        searchText: "xyz",
        limit: 10,
      });

      // Assert
      expect(result).toHaveLength(0);
    });

    it("returns empty array for user with no transactions", async () => {
      // Arrange
      const userId = generateId();

      // Act
      const result = await repository.findManyByDescription({
        userId,
        searchText: "store",
        limit: 10,
      });

      // Assert
      expect(result).toHaveLength(0);
    });

    it("handles exact string matches", async () => {
      // Arrange
      const userId = generateId();
      const accountId = generateId();

      const transactions = [
        fakeTransaction({
          userId,
          accountId,
          description: "Exact match",
        }),
        fakeTransaction({
          userId,
          accountId,
          description: "Not a match",
        }),
      ];

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const result = await repository.findManyByDescription({
        userId,
        searchText: "Exact match",
        limit: 10,
      });

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]?.description).toBe("Exact match");
    });

    it("handles substring matches", async () => {
      // Arrange
      const userId = generateId();
      const accountId = generateId();

      const transactions = [
        fakeTransaction({
          userId,
          accountId,
          description: "This is a long description with multiple words",
        }),
        fakeTransaction({
          userId,
          accountId,
          description: "Short desc",
        }),
      ];

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const result = await repository.findManyByDescription({
        userId,
        searchText: "long description",
        limit: 10,
      });

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]?.description).toBe(
        "This is a long description with multiple words",
      );
    });

    // Validation failures

    it("throws when limit is zero", async () => {
      // Arrange
      const userId = generateId();

      // Act & Assert
      await expect(
        repository.findManyByDescription({
          userId,
          searchText: "store",
          limit: 0,
        }),
      ).rejects.toThrow("Limit must be a positive integer");
    });

    it("throws when limit is negative", async () => {
      // Arrange
      const userId = generateId();

      // Act & Assert
      await expect(
        repository.findManyByDescription({
          userId,
          searchText: "store",
          limit: -1,
        }),
      ).rejects.toThrow("Limit must be a positive integer");
    });

    it("throws when limit is not integer", async () => {
      // Arrange
      const userId = generateId();

      // Act & Assert
      await expect(
        repository.findManyByDescription({
          userId,
          searchText: "store",
          limit: 3.5,
        }),
      ).rejects.toThrow("Limit must be a positive integer");
    });
  });

  describe("countByUserId", () => {
    // Happy path

    it("counts non-archived transactions for user", async () => {
      // Arrange
      const userId = generateId();

      // Active transactions for user
      await repository.create(fakeTransaction({ userId }));
      await repository.create(fakeTransaction({ userId }));

      // Archived transaction for user
      await repository.create(fakeTransaction({ userId, isArchived: true }));

      // Transaction belonging to another user
      await repository.create(fakeTransaction({ userId: generateId() }));

      // Act
      const result = await repository.countByUserId(userId);

      // Assert
      expect(result).toBe(2);
    });

    it("returns zero when no transactions exist", async () => {
      // Act
      const result = await repository.countByUserId(generateId());

      // Assert
      expect(result).toBe(0);
    });

    it("counts transactions in requested accounts", async () => {
      // Arrange
      const userId = generateId();
      const account1 = generateId();
      const account2 = generateId();

      await repository.create(fakeTransaction({ userId, accountId: account1 }));
      await repository.create(fakeTransaction({ userId, accountId: account2 }));
      await repository.create(fakeTransaction({ userId, accountId: account1 }));

      // Transaction in account that is not requested
      await repository.create(fakeTransaction({ userId }));

      // Act
      const result = await repository.countByUserId(userId, {
        accountIds: [account1, account2],
      });

      // Assert
      expect(result).toBe(3);
    });

    it("counts transactions in requested categories", async () => {
      // Arrange
      const userId = generateId();
      const category1 = generateId();
      const category2 = generateId();

      await repository.create(
        fakeTransaction({ userId, categoryId: category1 }),
      );
      await repository.create(
        fakeTransaction({ userId, categoryId: category2 }),
      );

      // Transactions in category that is not requested and without category
      await repository.create(
        fakeTransaction({ userId, categoryId: generateId() }),
      );
      await repository.create(
        fakeTransaction({ userId, categoryId: undefined }),
      );

      // Act
      const result = await repository.countByUserId(userId, {
        categoryIds: [category1, category2],
      });

      // Assert
      expect(result).toBe(2);
    });

    it("counts only uncategorized transactions when includeUncategorized is true and no categoryIds", async () => {
      // Arrange
      const userId = generateId();

      await repository.create(
        fakeTransaction({ userId, categoryId: undefined }),
      );
      await repository.create(
        fakeTransaction({ userId, categoryId: undefined }),
      );

      // Transaction with category
      await repository.create(
        fakeTransaction({ userId, categoryId: generateId() }),
      );

      // Act
      const result = await repository.countByUserId(userId, {
        includeUncategorized: true,
      });

      // Assert
      expect(result).toBe(2);
    });

    it("counts transactions in requested categories and uncategorized transactions", async () => {
      // Arrange
      const userId = generateId();
      const category1 = generateId();

      await repository.create(
        fakeTransaction({ userId, categoryId: category1 }),
      );
      await repository.create(
        fakeTransaction({ userId, categoryId: undefined }),
      );

      // Transaction in category that is not requested
      await repository.create(
        fakeTransaction({ userId, categoryId: generateId() }),
      );

      // Act
      const result = await repository.countByUserId(userId, {
        categoryIds: [category1],
        includeUncategorized: true,
      });

      // Assert
      expect(result).toBe(2);
    });

    it("counts transactions in requested currencies", async () => {
      // Arrange
      const userId = generateId();

      await repository.create(fakeTransaction({ userId, currency: "EUR" }));
      await repository.create(fakeTransaction({ userId, currency: "EUR" }));
      await repository.create(fakeTransaction({ userId, currency: "USD" }));

      // Act
      const result = await repository.countByUserId(userId, {
        currencies: ["EUR"],
      });

      // Assert
      expect(result).toBe(2);
    });

    it("counts transactions on or after dateAfter", async () => {
      // Arrange
      const userId = generateId();

      for (const date of ["2024-01-05", "2024-01-15", "2024-01-20"]) {
        await repository.create(
          fakeTransaction({ userId, date: toDateString(date) }),
        );
      }

      // Act
      const result = await repository.countByUserId(userId, {
        dateAfter: toDateString("2024-01-15"),
      });

      // Assert
      expect(result).toBe(2);
    });

    it("counts transactions on or before dateBefore", async () => {
      // Arrange
      const userId = generateId();

      for (const date of ["2024-01-10", "2024-01-20", "2024-01-25"]) {
        await repository.create(
          fakeTransaction({ userId, date: toDateString(date) }),
        );
      }

      // Act
      const result = await repository.countByUserId(userId, {
        dateBefore: toDateString("2024-01-20"),
      });

      // Assert
      expect(result).toBe(2);
    });

    it("counts transactions in date range (both boundaries inclusive)", async () => {
      // Arrange
      const userId = generateId();

      for (const date of [
        "2024-01-05",
        "2024-01-10",
        "2024-01-15",
        "2024-01-20",
        "2024-01-25",
      ]) {
        await repository.create(
          fakeTransaction({ userId, date: toDateString(date) }),
        );
      }

      // Act
      const result = await repository.countByUserId(userId, {
        dateAfter: toDateString("2024-01-10"),
        dateBefore: toDateString("2024-01-20"),
      });

      // Assert
      expect(result).toBe(3);
    });

    it("counts transactions of requested types", async () => {
      // Arrange
      const userId = generateId();

      await repository.create(fakeIncome({ userId }));
      await repository.create(fakeExpense({ userId }));
      await repository.create(fakeTransferIn({ userId }));
      await repository.create(fakeTransferOut({ userId }));

      // Act
      const result = await repository.countByUserId(userId, {
        types: ["INCOME", "EXPENSE"],
      });

      // Assert
      expect(result).toBe(2);
    });

    it("counts transactions that match all combined filters", async () => {
      // Arrange
      const userId = generateId();
      const accountId = generateId();
      const date = toDateString("2024-01-15");

      // Matching transaction
      await repository.create(fakeIncome({ userId, accountId, date }));

      // Transactions that miss one filter each
      await repository.create(fakeIncome({ userId, date }));
      await repository.create(fakeExpense({ userId, accountId, date }));
      await repository.create(
        fakeIncome({ userId, accountId, date: toDateString("2024-02-15") }),
      );

      // Act
      const result = await repository.countByUserId(userId, {
        accountIds: [accountId],
        dateAfter: toDateString("2024-01-01"),
        dateBefore: toDateString("2024-01-31"),
        types: ["INCOME"],
      });

      // Assert
      expect(result).toBe(1);
    });

    it("returns zero when filters match no transactions", async () => {
      // Arrange
      const userId = generateId();

      await repository.create(fakeTransaction({ userId }));

      // Act
      const result = await repository.countByUserId(userId, {
        accountIds: [generateId()],
        categoryIds: [generateId()],
      });

      // Assert
      expect(result).toBe(0);
    });

    it("counts all transactions when they take more than 1 MB", async () => {
      // Arrange
      const userId = generateId();
      const itemCount = 30;

      // 30 raw items of about 40 KB each make 1.2 MB in all.
      // One query reads at most 1 MB of them.
      const items = Array.from({ length: itemCount }, (_, index) => ({
        userId,
        id: generateId(),
        createdAtSortable: `2000-01-01T00:00:00.000Z#${String(index).padStart(4, "0")}`,
        date: "2024-01-01",
        isArchived: false,
        padding: "x".repeat(40000),
      }));

      for (const item of items) {
        await client.send(new PutCommand({ TableName: tableName, Item: item }));
      }

      // Act
      const result = await repository.countByUserId(userId);

      // Assert
      expect(result).toBe(itemCount);
    });
  });

  describe("create", () => {
    // Happy path

    it("persists transaction", async () => {
      // Arrange
      const transaction = fakeTransaction();

      // Act
      await repository.create(transaction);

      // Assert
      const stored = await repository.findOneById({
        id: transaction.id,
        userId: transaction.userId,
      });
      expect(stored).toEqual(transaction);
    });

    it("persists transaction without optional fields", async () => {
      // Arrange
      const transaction = fakeTransaction({
        categoryId: undefined,
        description: undefined,
        transferId: undefined,
      });

      // Act
      await repository.create(transaction);

      // Assert
      const stored = await repository.findOneById({
        id: transaction.id,
        userId: transaction.userId,
      });
      expect(stored).toEqual(transaction);
    });

    it("persists transaction with compoundTransaction", async () => {
      // Arrange
      const transaction = fakeExpense({
        compoundTransaction: {
          id: generateId(),
          totalAmount: 15,
        },
      });

      // Act
      await repository.create(transaction);

      // Assert
      const stored = await repository.findOneById({
        id: transaction.id,
        userId: transaction.userId,
      });
      expect(stored).toEqual(transaction);
    });

    it("includes createdAtSortable in raw DynamoDB item", async () => {
      // Arrange
      const transaction = fakeTransaction();

      // Act
      await repository.create(transaction);

      // Assert
      const { Item: rawItem } = await client.send(
        new GetCommand({
          TableName: tableName,
          Key: { userId: transaction.userId, id: transaction.id },
        }),
      );

      expect(rawItem).toBeDefined();
      expect(rawItem?.["createdAtSortable"]).toMatch(
        new RegExp(`^${transaction.createdAt}#.+`),
      );
    });

    it("persists version = 0", async () => {
      // Arrange
      const transaction = fakeTransaction({ version: 0 });

      // Act
      await repository.create(transaction);

      // Assert
      const loaded = await repository.findOneById({
        id: transaction.id,
        userId: transaction.userId,
      });
      expect(loaded?.version).toBe(0);
    });

    // Validation failures

    it("rejects when transaction with same ID already exists", async () => {
      // Arrange
      const transaction = fakeTransaction();
      await repository.create(transaction);

      const duplicate = fakeTransaction({
        id: transaction.id,
        userId: transaction.userId,
      });

      // Act & Assert
      await expect(repository.create(duplicate)).rejects.toMatchObject({
        message: "Transaction with this ID already exists",
      });
    });
  });

  describe("update", () => {
    // Happy path

    it("persists every field on passed Transaction", async () => {
      // Arrange
      const userId = generateId();
      const currentCategory = fakeCategory({ userId, type: "EXPENSE" });
      const created = fakeExpense({
        userId,
        categoryId: currentCategory.id,
        amount: 75.0,
        currency: "USD",
        date: toDateString("2024-01-20"),
        description: "Original description",
      });
      await repository.create(created);

      const newAccount = fakeAccount({ userId, currency: "EUR" });
      const newCategory = fakeCategory({ userId, type: "INCOME" });

      // Act
      const updated = await repository.update(
        created.update(
          {
            account: newAccount,
            category: newCategory,
            type: "INCOME",
            amount: 100.0,
            date: toDateString("2024-02-01"),
            description: "Updated description",
          },
          { currentCategory },
        ),
      );

      // Assert
      const stored = await repository.findOneById({
        id: created.id,
        userId,
      });
      expect(stored).toEqual(updated);
    });

    it("increments version by 1", async () => {
      // Arrange
      const created = fakeTransaction({ categoryId: undefined });
      await repository.create(created);

      // Act
      const updated = await repository.update(
        created.update({ amount: 50 }, { currentCategory: undefined }),
      );

      // Assert
      expect(updated.version).toBe(created.version + 1);

      const stored = await repository.findOneById({
        id: created.id,
        userId: created.userId,
      });
      expect(stored?.version).toBe(updated.version);
    });

    it("removes cleared optional fields from stored record", async () => {
      // Arrange
      const userId = generateId();
      const currentCategory = fakeCategory({ userId });
      const created = fakeTransaction({
        userId,
        description: "Test description",
        categoryId: currentCategory.id,
      });
      await repository.create(created);

      // Act
      await repository.update(
        created.update(
          { description: null, category: null },
          { currentCategory },
        ),
      );

      // Assert
      const stored = await repository.findOneById({
        id: created.id,
        userId,
      });
      expect(stored?.description).toBeUndefined();
      expect(stored?.categoryId).toBeUndefined();
    });

    it("preserves createdAtSortable GSI sort key across updates", async () => {
      // Arrange
      const userId = generateId();
      const created = fakeTransaction({ userId, categoryId: undefined });
      await repository.create(created);

      const { Item: before } = await client.send(
        new GetCommand({
          TableName: tableName,
          Key: { userId, id: created.id },
        }),
      );

      // Act
      await repository.update(
        created.update({ amount: 999 }, { currentCategory: undefined }),
      );

      // Assert
      const { Item: after } = await client.send(
        new GetCommand({
          TableName: tableName,
          Key: { userId, id: created.id },
        }),
      );
      expect(after?.["createdAtSortable"]).toBe(before?.["createdAtSortable"]);
    });

    // Validation failures

    it("throws VersionConflictError when version is stale", async () => {
      // Arrange
      const created = fakeTransaction({ version: 0, categoryId: undefined });
      await repository.create(created);
      await repository.update(
        created.update({ amount: 50 }, { currentCategory: undefined }),
      );

      // Stale write expects v0 but disk is at v1
      const staleUpdate = created.update(
        { amount: 99 },
        { currentCategory: undefined },
      );

      // Act & Assert
      await expect(repository.update(staleUpdate)).rejects.toThrow(
        VersionConflictError,
      );
    });

    it("throws NOT_FOUND when transaction does not exist", async () => {
      // Arrange
      const transaction = fakeTransaction();

      // Act & Assert
      await expect(repository.update(transaction)).rejects.toThrow(
        "Transaction not found",
      );
    });

    it("throws NOT_FOUND when userId does not match", async () => {
      // Arrange
      const owner = generateId();
      const other = generateId();
      const created = fakeTransaction({ userId: owner });
      await repository.create(created);

      // Act & Assert
      await expect(
        repository.update(
          Transaction.fromPersistence({
            ...created.toData(),
            userId: other,
          }),
        ),
      ).rejects.toThrow("Transaction not found");

      // Verify original transaction is unchanged
      const original = await repository.findOneById({
        id: created.id,
        userId: owner,
      });
      expect(original).toEqual(created);
    });
  });

  describe("hasTransactionsForCategory", () => {
    // Happy path

    it("returns true when user has active transaction in category", async () => {
      // Arrange
      const userId = generateId();
      const categoryId = generateId();

      // Active transaction for user in category
      await repository.create(fakeExpense({ userId, categoryId }));

      // Act
      const result = await repository.hasTransactionsForCategory({
        categoryId,
        userId,
      });

      // Assert
      expect(result).toBe(true);
    });

    it("returns false when user has transactions only in other category", async () => {
      // Arrange
      const userId = generateId();
      const categoryId = generateId();
      const otherCategoryId = generateId();

      // Active transaction for user in other category
      await repository.create(
        fakeExpense({ userId, categoryId: otherCategoryId }),
      );

      // Act
      const result = await repository.hasTransactionsForCategory({
        categoryId,
        userId,
      });

      // Assert
      expect(result).toBe(false);
    });

    it("returns false when all transactions in category are archived", async () => {
      // Arrange
      const userId = generateId();
      const categoryId = generateId();

      // Archived transaction for user in category
      await repository.create(
        fakeExpense({ userId, categoryId, isArchived: true }),
      );

      // Act
      const result = await repository.hasTransactionsForCategory({
        categoryId,
        userId,
      });

      // Assert
      expect(result).toBe(false);
    });

    it("returns false when only another user has transactions in category", async () => {
      // Arrange
      const userId = generateId();
      const otherUserId = generateId();
      const categoryId = generateId();

      // Active transaction for another user in category
      await repository.create(fakeExpense({ userId: otherUserId, categoryId }));

      // Act
      const result = await repository.hasTransactionsForCategory({
        categoryId,
        userId,
      });

      // Assert
      expect(result).toBe(false);
    });
  });

  describe("detectPatterns", () => {
    // Happy path

    it("returns empty array for new user with no transactions", async () => {
      // Arrange
      const userId = generateId();

      // Act
      const result = await repository.detectPatterns({
        userId,
        type: "INCOME",
        limit: 3,
        sampleSize: 100,
      });

      // Assert
      expect(result).toEqual([]);
    });

    it("returns empty array when no transactions have category", async () => {
      // Arrange
      const userId = generateId();
      const transactions = [
        fakeIncome({
          userId,
          categoryId: undefined,
        }),
        fakeIncome({
          userId,
          categoryId: undefined,
        }),
      ];

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const result = await repository.detectPatterns({
        userId,
        type: "INCOME",
        limit: 3,
        sampleSize: 100,
      });

      // Assert
      expect(result).toEqual([]);
    });

    it("returns patterns sorted by usage count descending", async () => {
      // Arrange
      const userId = generateId();
      const account1 = generateId();
      const category1 = generateId();
      const account2 = generateId();
      const category2 = generateId();
      const account3 = generateId();
      const category3 = generateId();

      const transactions = [
        // Pattern 1: account1 + category1 (3 occurrences)
        fakeIncome({
          userId,
          accountId: account1,
          categoryId: category1,
        }),
        fakeIncome({
          userId,
          accountId: account1,
          categoryId: category1,
        }),
        fakeIncome({
          userId,
          accountId: account1,
          categoryId: category1,
        }),
        // Pattern 2: account2 + category2 (2 occurrences)
        fakeIncome({
          userId,
          accountId: account2,
          categoryId: category2,
        }),
        fakeIncome({
          userId,
          accountId: account2,
          categoryId: category2,
        }),
        // Pattern 3: account3 + category3 (1 occurrence)
        fakeIncome({
          userId,
          accountId: account3,
          categoryId: category3,
        }),
      ];

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const result = await repository.detectPatterns({
        userId,
        type: "INCOME",
        limit: 3,
        sampleSize: 100,
      });

      // Assert
      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({
        accountId: account1,
        categoryId: category1,
      });
      expect(result[1]).toEqual({
        accountId: account2,
        categoryId: category2,
      });
      expect(result[2]).toEqual({
        accountId: account3,
        categoryId: category3,
      });
    });

    it("returns only top N patterns based on limit", async () => {
      // Arrange
      const userId = generateId();
      const transactions = [];

      // Account/category IDs as proper UUIDs
      const accountIds = Array.from({ length: 5 }, generateId);
      const categoryIds = Array.from({ length: 5 }, generateId);

      // 5 different patterns with different usage counts
      for (let i = 0; i < 5; i++) {
        for (let j = 0; j <= i; j++) {
          transactions.push(
            fakeExpense({
              userId,
              accountId: accountIds[i],
              categoryId: categoryIds[i],
            }),
          );
        }
      }

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const result = await repository.detectPatterns({
        userId,
        type: "EXPENSE",
        limit: 3,
        sampleSize: 100,
      });

      // Assert
      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({
        accountId: accountIds[4],
        categoryId: categoryIds[4],
      }); // Most frequent (5 uses)
      expect(result[1]).toEqual({
        accountId: accountIds[3],
        categoryId: categoryIds[3],
      }); // Second most frequent (4 uses)
      expect(result[2]).toEqual({
        accountId: accountIds[2],
        categoryId: categoryIds[2],
      }); // Third most frequent (3 uses)
    });

    it("sorts deterministically when usage counts are equal", async () => {
      // Arrange
      const userId = generateId();
      // Predefined UUIDs in v4 format (correct version 4 and variant 8-b bits)
      // chosen so we can predict deterministic sort order
      const accountA = toId("11111111-1111-4111-8111-111111111111");
      const accountB = toId("22222222-2222-4222-8222-222222222222");
      const categoryA = toId("11111111-1111-4111-8111-111111111111");
      const categoryB = toId("22222222-2222-4222-8222-222222222222");
      const categoryC = toId("33333333-3333-4333-8333-333333333333");

      const transactions = [
        // Pattern 1: accountB + categoryB (2 occurrences)
        fakeIncome({
          userId,
          accountId: accountB,
          categoryId: categoryB,
          amount: 100.0,
          currency: "USD",
        }),
        fakeIncome({
          userId,
          accountId: accountB,
          categoryId: categoryB,
          amount: 150.0,
          currency: "USD",
        }),
        // Pattern 2: accountA + categoryA (2 occurrences, same count)
        fakeIncome({
          userId,
          accountId: accountA,
          categoryId: categoryA,
        }),
        fakeIncome({
          userId,
          accountId: accountA,
          categoryId: categoryA,
        }),
        // Pattern 3: accountA + categoryC (2 occurrences, same account different category)
        fakeIncome({
          userId,
          accountId: accountA,
          categoryId: categoryC,
        }),
        fakeIncome({
          userId,
          accountId: accountA,
          categoryId: categoryC,
        }),
      ];

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const result = await repository.detectPatterns({
        userId,
        type: "INCOME",
        limit: 3,
        sampleSize: 100,
      });

      // Assert
      expect(result).toHaveLength(3);
      expect(result[0]).toEqual({
        accountId: accountA,
        categoryId: categoryA,
      });
      expect(result[1]).toEqual({
        accountId: accountA,
        categoryId: categoryC,
      });
      expect(result[2]).toEqual({
        accountId: accountB,
        categoryId: categoryB,
      });
    });

    it("filters by transaction type correctly", async () => {
      // Arrange
      const userId = generateId();
      const accountId = generateId();
      const categoryIncome = generateId();
      const categoryExpense = generateId();
      const categoryRefund = generateId();

      const transactions = [
        // Income transactions
        fakeIncome({
          userId,
          accountId,
          categoryId: categoryIncome,
        }),
        fakeIncome({
          userId,
          accountId,
          categoryId: categoryIncome,
        }),
        // Expense transactions
        fakeExpense({
          userId,
          accountId,
          categoryId: categoryExpense,
        }),
        fakeExpense({
          userId,
          accountId,
          categoryId: categoryExpense,
        }),
        // Refund transactions
        fakeRefund({
          userId,
          accountId,
          categoryId: categoryRefund,
        }),
        fakeRefund({
          userId,
          accountId,
          categoryId: categoryRefund,
        }),
        // Transfer transactions (excluded from result)
        fakeTransferIn({
          userId,
          accountId,
        }),
      ];

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const incomeResult = await repository.detectPatterns({
        userId,
        type: "INCOME",
        limit: 3,
        sampleSize: 100,
      });

      const expenseResult = await repository.detectPatterns({
        userId,
        type: "EXPENSE",
        limit: 3,
        sampleSize: 100,
      });

      const refundResult = await repository.detectPatterns({
        userId,
        type: "REFUND",
        limit: 3,
        sampleSize: 100,
      });

      // Assert
      expect(incomeResult).toHaveLength(1);
      expect(incomeResult[0]).toEqual({
        accountId,
        categoryId: categoryIncome,
      });

      // Assert
      expect(expenseResult).toHaveLength(1);
      expect(expenseResult[0]).toEqual({
        accountId,
        categoryId: categoryExpense,
      });

      // Assert
      expect(refundResult).toHaveLength(1);
      expect(refundResult[0]).toEqual({
        accountId,
        categoryId: categoryRefund,
      });
    });

    it("excludes archived transactions", async () => {
      // Arrange
      const userId = generateId();
      const account1 = generateId();
      const category1 = generateId();
      const account2 = generateId();
      const category2 = generateId();

      const transactions = [
        fakeIncome({
          userId,
          accountId: account1,
          categoryId: category1,
          isArchived: true,
        }),
        fakeIncome({
          userId,
          accountId: account2,
          categoryId: category2,
        }),
      ];

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const result = await repository.detectPatterns({
        userId,
        type: "INCOME",
        limit: 3,
        sampleSize: 100,
      });

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        accountId: account2,
        categoryId: category2,
      });
    });

    it("respects sample size limit", async () => {
      // Arrange
      const userId = generateId();
      const account1 = generateId();
      const category1 = generateId();
      const account2 = generateId();
      const category2 = generateId();

      // Create 5+5 transactions
      const createInputs1: Transaction[] = [];
      for (let i = 0; i < 5; i++) {
        createInputs1.push(
          fakeIncome({
            userId,
            accountId: account1,
            categoryId: category1,
          }),
        );
      }
      for (const transaction of createInputs1) {
        await repository.create(transaction);
      }

      const createInputs2: Transaction[] = [];
      for (let i = 0; i < 5; i++) {
        createInputs2.push(
          fakeIncome({
            userId,
            accountId: account2,
            categoryId: category2,
          }),
        );
      }
      for (const transaction of createInputs2) {
        await repository.create(transaction);
      }

      // Act
      const result = await repository.detectPatterns({
        userId,
        type: "INCOME",
        limit: 3,
        sampleSize: 5,
      });

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        accountId: account2,
        categoryId: category2,
        // Only 5 transactions analyzed due to sample size limit
      });
    });

    it("returns only top N patterns based on limit parameter", async () => {
      // Arrange
      const userId = generateId();
      const transactions = [];
      const accountIds = Array.from({ length: 5 }, generateId);
      const categoryIds = Array.from({ length: 5 }, generateId);

      // Create 5 different patterns
      for (let i = 0; i < 5; i++) {
        transactions.push(
          fakeIncome({
            userId,
            accountId: accountIds[i],
            categoryId: categoryIds[i],
          }),
        );
      }

      for (const transaction of transactions) {
        await repository.create(transaction);
      }

      // Act
      const result = await repository.detectPatterns({
        userId,
        type: "INCOME",
        limit: 2,
        sampleSize: 100,
      });

      // Assert
      expect(result).toHaveLength(2);
    });

    it("isolates patterns by user", async () => {
      // Arrange
      const user1 = generateId();
      const user2 = generateId();
      const account1 = generateId();
      const category1 = generateId();
      const account2 = generateId();
      const category2 = generateId();

      const user1Transactions: Transaction[] = [
        fakeIncome({
          userId: user1,
          accountId: account1,
          categoryId: category1,
        }),
      ];
      const user2Transactions: Transaction[] = [
        fakeIncome({
          userId: user2,
          accountId: account2,
          categoryId: category2,
        }),
      ];

      for (const transaction of [...user1Transactions, ...user2Transactions]) {
        await repository.create(transaction);
      }

      // Act
      const user1Result = await repository.detectPatterns({
        userId: user1,
        type: "INCOME",
        limit: 3,
        sampleSize: 100,
      });
      const user2Result = await repository.detectPatterns({
        userId: user2,
        type: "INCOME",
        limit: 3,
        sampleSize: 100,
      });

      // Assert
      expect(user1Result).toHaveLength(1);
      expect(user1Result[0]).toEqual({
        accountId: account1,
        categoryId: category1,
      });

      expect(user2Result).toHaveLength(1);
      expect(user2Result[0]).toEqual({
        accountId: account2,
        categoryId: category2,
      });
    });

    // Validation failures

    it("throws when limit is zero", async () => {
      // Arrange
      const userId = generateId();

      // Act & Assert
      await expect(
        repository.detectPatterns({
          userId,
          type: "INCOME",
          limit: 0,
          sampleSize: 100,
        }),
      ).rejects.toThrow("Limit must be a positive integer");
    });

    it("throws when limit is negative", async () => {
      // Arrange
      const userId = generateId();

      // Act & Assert
      await expect(
        repository.detectPatterns({
          userId,
          type: "INCOME",
          limit: -1,
          sampleSize: 100,
        }),
      ).rejects.toThrow("Limit must be a positive integer");
    });

    it("throws when limit is not integer", async () => {
      // Arrange
      const userId = generateId();

      // Act & Assert
      await expect(
        repository.detectPatterns({
          userId,
          type: "INCOME",
          limit: 3.5,
          sampleSize: 100,
        }),
      ).rejects.toThrow("Limit must be a positive integer");
    });

    it("throws when sampleSize is zero", async () => {
      // Arrange
      const userId = generateId();

      // Act & Assert
      await expect(
        repository.detectPatterns({
          userId,
          type: "INCOME",
          limit: 3,
          sampleSize: 0,
        }),
      ).rejects.toThrow("Sample size must be a positive integer");
    });

    it("throws when sampleSize is negative", async () => {
      // Arrange
      const userId = generateId();

      // Act & Assert
      await expect(
        repository.detectPatterns({
          userId,
          type: "INCOME",
          limit: 3,
          sampleSize: -1,
        }),
      ).rejects.toThrow("Sample size must be a positive integer");
    });

    it("throws when sampleSize is not integer", async () => {
      // Arrange
      const userId = generateId();

      // Act & Assert
      await expect(
        repository.detectPatterns({
          userId,
          type: "INCOME",
          limit: 3,
          sampleSize: 50.5,
        }),
      ).rejects.toThrow("Sample size must be a positive integer");
    });
  });

  describe("hydration - data corruption detection", () => {
    it("throws when amount is missing from database record", async () => {
      // Arrange
      const userId = generateId();
      const transaction = fakeTransaction({ userId });
      await repository.create(transaction);

      // Corrupt record by removing amount
      await client.send(
        new UpdateCommand({
          TableName: tableName,
          Key: { userId, id: transaction.id },
          UpdateExpression: "REMOVE amount",
        }),
      );

      // Act & Assert
      await expect(
        repository.findOneById({ id: transaction.id, userId }),
      ).rejects.toThrow();
    });
  });
});
