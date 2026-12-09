import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDynamoDBDocumentClient } from "../utils/dynamo-client";
import { truncateTable } from "../utils/test-utils/dynamodb-helpers";
import {
  acquireLock,
  isExecuted,
  markExecuted,
  releaseLock,
} from "./migrations-table";

describe("Migrations Table Operations", () => {
  let client: DynamoDBDocumentClient;
  const tableName = process.env["MIGRATIONS_TABLE_NAME"] || "";

  beforeAll(() => {
    client = createDynamoDBDocumentClient();
  });

  beforeEach(async () => {
    // Clean up the migrations table before each test
    await truncateTable(client, tableName, { partitionKey: "PK" });
  });

  // ==========================================================================
  // Migration History Tests
  // ==========================================================================

  describe("Migration History Operations", () => {
    describe("isExecuted", () => {
      it("returns false when migration has not been executed", async () => {
        const executed = await isExecuted(client, tableName, "20231203120000");
        expect(executed).toBe(false);
      });

      it("returns true when migration has been executed", async () => {
        await markExecuted(client, tableName, "20231203120000");

        const executed = await isExecuted(client, tableName, "20231203120000");
        expect(executed).toBe(true);
      });
    });

    describe("markExecuted", () => {
      it("creates migration history record", async () => {
        await markExecuted(client, tableName, "20231203120000");

        const executed = await isExecuted(client, tableName, "20231203120000");
        expect(executed).toBe(true);
      });

      it("handles marking same migration multiple times", async () => {
        await markExecuted(client, tableName, "20231203120000");
        await markExecuted(client, tableName, "20231203120000");

        const executed = await isExecuted(client, tableName, "20231203120000");
        expect(executed).toBe(true);
      });

      it("creates records for multiple migrations", async () => {
        await markExecuted(client, tableName, "20231203120000");
        await markExecuted(client, tableName, "20231203130000");
        await markExecuted(client, tableName, "20231204090000");

        expect(await isExecuted(client, tableName, "20231203120000")).toBe(
          true,
        );
        expect(await isExecuted(client, tableName, "20231203130000")).toBe(
          true,
        );
        expect(await isExecuted(client, tableName, "20231204090000")).toBe(
          true,
        );
      });
    });
  });

  // ==========================================================================
  // Migration Lock Tests
  // ==========================================================================

  describe("Migration Lock Operations", () => {
    describe("acquireLock", () => {
      it("acquires lock when none exists", async () => {
        await acquireLock(client, tableName);

        const result = await client.send(
          new GetCommand({ TableName: tableName, Key: { PK: "LOCK" } }),
        );
        expect(result.Item).toEqual({
          PK: "LOCK",
          acquiredAt: expect.any(String),
        });
      });

      it("acquires lock again after release", async () => {
        // Arrange
        await acquireLock(client, tableName);
        await releaseLock(client, tableName);

        // Act & Assert
        await expect(acquireLock(client, tableName)).resolves.not.toThrow();
      });

      it("throws error when lock already exists", async () => {
        await acquireLock(client, tableName);

        await expect(acquireLock(client, tableName)).rejects.toThrow(
          "Migration lock already held",
        );
      });
    });

    describe("releaseLock", () => {
      it("releases existing lock", async () => {
        await acquireLock(client, tableName);
        await releaseLock(client, tableName);

        const result = await client.send(
          new GetCommand({ TableName: tableName, Key: { PK: "LOCK" } }),
        );
        expect(result.Item).toBeUndefined();
      });

      it("does not throw error when releasing non-existent lock", async () => {
        await expect(releaseLock(client, tableName)).resolves.not.toThrow();
      });
    });
  });
});
