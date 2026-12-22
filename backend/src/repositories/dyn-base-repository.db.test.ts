import {
  DynamoDBDocumentClient,
  PutCommand,
  QueryCommandInput,
} from "@aws-sdk/lib-dynamodb";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { ZodError, z } from "zod";
import { createMockLogger } from "../test-utils/providers/logger-mocks";
import { generateId } from "../types/id";
import { createDynamoDBClient } from "../utils/dynamodb-client";
import { truncateTable } from "../utils/dynamodb-helpers";
import { requireEnv } from "../utils/require-env";
import { DynBaseRepository, QueryResult } from "./dyn-base-repository";

const testSchema = z.object({
  id: z.string(),
  name: z.string(),
});

class TestRepo extends DynBaseRepository {
  constructor({
    documentClient,
    tableName,
  }: {
    documentClient: DynamoDBDocumentClient;
    tableName: string;
  }) {
    super({
      documentClient,
      logger: createMockLogger(),
      tableName,
    });
  }

  async run<T>(args: {
    params: QueryCommandInput;
    pageSize?: number;
    schema: z.ZodType<T>;
  }): Promise<QueryResult<T>> {
    return this.paginateQuery<T>(args);
  }
}

describe("DynBaseRepository", () => {
  let repo: TestRepo;
  const tableName = requireEnv("TRANSACTIONS_TABLE_NAME");
  const client = DynamoDBDocumentClient.from(createDynamoDBClient());

  beforeAll(() => {
    repo = new TestRepo({ documentClient: client, tableName });
  });

  beforeEach(async () => {
    await truncateTable({
      client,
      tableName,
      keySchema: {
        partitionKey: "userId",
        sortKey: "id",
      },
    });
  });

  // Query reads items in id order, because id is the sort key.
  async function putItems(
    userId: string,
    items: Record<string, unknown>[],
  ): Promise<void> {
    for (const item of items) {
      await client.send(
        new PutCommand({ TableName: tableName, Item: { userId, ...item } }),
      );
    }
  }

  function queryParams(userId: string): QueryCommandInput {
    return {
      TableName: tableName,
      KeyConditionExpression: "userId = :userId",
      ExpressionAttributeValues: { ":userId": userId },
    };
  }

  function matchingQueryParams(userId: string): QueryCommandInput {
    return {
      TableName: tableName,
      KeyConditionExpression: "userId = :userId",
      FilterExpression: "isMatch = :isMatch",
      ExpressionAttributeValues: { ":userId": userId, ":isMatch": true },
    };
  }

  describe("paginateQuery", () => {
    // Happy path

    it("returns hydrated items", async () => {
      // Arrange
      const userId = generateId();
      await putItems(userId, [
        { id: "01", name: "Test1" },
        { id: "02", name: "Test2" },
      ]);

      // Act
      const result = await repo.run({
        params: queryParams(userId),
        schema: testSchema,
      });

      // Assert
      expect(result).toEqual({
        items: [
          { id: "01", name: "Test1" },
          { id: "02", name: "Test2" },
        ],
        hasNextPage: false,
      });
    });

    it("returns empty result when no items match", async () => {
      // Arrange
      const userId = generateId();

      // Act
      const result = await repo.run({
        params: queryParams(userId),
        pageSize: 2,
        schema: testSchema,
      });

      // Assert
      expect(result).toEqual({ items: [], hasNextPage: false });
    });

    it("returns full page when selective filter needs more than one call", async () => {
      // Arrange
      const userId = generateId();

      // First page size of items holds only one match.
      await putItems(userId, [
        { id: "01", name: "Test1", isMatch: true },
        { id: "02", name: "Test2", isMatch: false },
        { id: "03", name: "Test3", isMatch: false },
        { id: "04", name: "Test4", isMatch: false },
        { id: "05", name: "Test5", isMatch: true },
        { id: "06", name: "Test6", isMatch: false },
        { id: "07", name: "Test7", isMatch: true },
        { id: "08", name: "Test8", isMatch: true },
      ]);

      // Act
      const result = await repo.run({
        params: matchingQueryParams(userId),
        pageSize: 3,
        schema: testSchema,
      });

      // Assert
      expect(result.items.map((item) => item.id)).toEqual(["01", "05", "07"]);
      expect(result.hasNextPage).toBe(true);
    });

    it("returns at most pageSize items when last call reads more matches than needed", async () => {
      // Arrange
      const userId = generateId();

      // First page size of items holds one match, all later items match.
      await putItems(userId, [
        { id: "01", name: "Test1", isMatch: true },
        { id: "02", name: "Test2", isMatch: false },
        { id: "03", name: "Test3", isMatch: true },
        { id: "04", name: "Test4", isMatch: true },
        { id: "05", name: "Test5", isMatch: true },
        { id: "06", name: "Test6", isMatch: true },
        { id: "07", name: "Test7", isMatch: true },
      ]);

      // Act
      const result = await repo.run({
        params: matchingQueryParams(userId),
        pageSize: 2,
        schema: testSchema,
      });

      // Assert
      expect(result.items.map((item) => item.id)).toEqual(["01", "03"]);
      expect(result.hasNextPage).toBe(true);
    });

    it("returns hasNextPage true when items were cut off from last items in database", async () => {
      // Arrange
      const userId = generateId();

      // First page size of items holds one match, last two items both match.
      await putItems(userId, [
        { id: "01", name: "Test1", isMatch: true },
        { id: "02", name: "Test2", isMatch: false },
        { id: "03", name: "Test3", isMatch: true },
        { id: "04", name: "Test4", isMatch: true },
      ]);

      // Act
      const result = await repo.run({
        params: matchingQueryParams(userId),
        pageSize: 2,
        schema: testSchema,
      });

      // Assert
      expect(result.items.map((item) => item.id)).toEqual(["01", "03"]);
      expect(result.hasNextPage).toBe(true);
    });

    it("returns hasNextPage false when all matches fit in page", async () => {
      // Arrange
      const userId = generateId();

      // Fewer matches than page size.
      await putItems(userId, [
        { id: "01", name: "Test1", isMatch: true },
        { id: "02", name: "Test2", isMatch: false },
        { id: "03", name: "Test3", isMatch: true },
        { id: "04", name: "Test4", isMatch: false },
      ]);

      // Act
      const result = await repo.run({
        params: matchingQueryParams(userId),
        pageSize: 3,
        schema: testSchema,
      });

      // Assert
      expect(result.items.map((item) => item.id)).toEqual(["01", "03"]);
      expect(result.hasNextPage).toBe(false);
    });

    it("returns all items when pageSize is not set", async () => {
      // Arrange
      const userId = generateId();
      await putItems(userId, [
        { id: "01", name: "Test1", isMatch: true },
        { id: "02", name: "Test2", isMatch: false },
        { id: "03", name: "Test3", isMatch: true },
        { id: "04", name: "Test4", isMatch: true },
      ]);

      // Act
      const result = await repo.run({
        params: matchingQueryParams(userId),
        schema: testSchema,
      });

      // Assert
      expect(result.items.map((item) => item.id)).toEqual(["01", "03", "04"]);
      expect(result.hasNextPage).toBe(false);
    });

    // Validation failures

    it("fails with Zod issue path when required field is missing", async () => {
      // Arrange
      const userId = generateId();
      await putItems(userId, [{ id: "01" }]);

      // Act
      const promise = repo.run({
        params: queryParams(userId),
        schema: testSchema,
      });

      // Assert
      await expect(promise).rejects.toBeInstanceOf(ZodError);
      await promise.catch((error: unknown) => {
        const zodError = error as ZodError;
        expect(zodError.issues).toContainEqual(
          expect.objectContaining({ path: ["name"] }),
        );
      });
    });

    it("fails with Zod issue path when field type mismatches", async () => {
      // Arrange
      const userId = generateId();
      await putItems(userId, [{ id: "01", name: 123 }]);

      // Act
      const promise = repo.run({
        params: queryParams(userId),
        schema: testSchema,
      });

      // Assert
      await expect(promise).rejects.toBeInstanceOf(ZodError);
      await promise.catch((error: unknown) => {
        const zodError = error as ZodError;
        expect(zodError.issues).toContainEqual(
          expect.objectContaining({ path: ["name"], code: "invalid_type" }),
        );
      });
    });

    it("fails when invalid item appears in later call", async () => {
      // Arrange
      const userId = generateId();

      // First call reads one item with no match, second call reads invalid match.
      await putItems(userId, [
        { id: "01", name: "Test1", isMatch: false },
        { id: "02", isMatch: true },
      ]);

      // Act & Assert
      await expect(
        repo.run({
          params: matchingQueryParams(userId),
          pageSize: 1,
          schema: testSchema,
        }),
      ).rejects.toThrow(ZodError);
    });
  });
});
