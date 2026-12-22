import { DynamoDBDocumentClient, GetCommand } from "@aws-sdk/lib-dynamodb";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createDynamoDBClient } from "../utils/dynamodb-client";
import { truncateTable } from "../utils/dynamodb-helpers";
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
    client = DynamoDBDocumentClient.from(createDynamoDBClient());
  });

  beforeEach(async () => {
    // Clean up migrations table before each test
    await truncateTable({
      client,
      tableName,
      keySchema: { partitionKey: "PK" },
    });
  });

  describe("isExecuted", () => {
    // Happy path

    it("returns false when migration has not been executed", async () => {
      // Act
      const executed = await isExecuted({
        client,
        tableName,
        timestamp: "20231203120000",
      });

      // Assert
      expect(executed).toBe(false);
    });

    it("returns true when migration has been executed", async () => {
      // Arrange
      await markExecuted({ client, tableName, timestamp: "20231203120000" });

      // Act
      const executed = await isExecuted({
        client,
        tableName,
        timestamp: "20231203120000",
      });

      // Assert
      expect(executed).toBe(true);
    });
  });

  describe("markExecuted", () => {
    // Happy path

    it("creates migration history record", async () => {
      // Act
      await markExecuted({ client, tableName, timestamp: "20231203120000" });

      // Assert
      const executed = await isExecuted({
        client,
        tableName,
        timestamp: "20231203120000",
      });
      expect(executed).toBe(true);
    });

    it("handles marking same migration multiple times", async () => {
      // Arrange
      await markExecuted({ client, tableName, timestamp: "20231203120000" });

      // Act
      await markExecuted({ client, tableName, timestamp: "20231203120000" });

      // Assert
      const executed = await isExecuted({
        client,
        tableName,
        timestamp: "20231203120000",
      });
      expect(executed).toBe(true);
    });

    it("creates records for multiple migrations", async () => {
      // Act
      await markExecuted({ client, tableName, timestamp: "20231203120000" });
      await markExecuted({ client, tableName, timestamp: "20231203130000" });
      await markExecuted({ client, tableName, timestamp: "20231204090000" });

      // Assert
      expect(
        await isExecuted({ client, tableName, timestamp: "20231203120000" }),
      ).toBe(true);
      expect(
        await isExecuted({ client, tableName, timestamp: "20231203130000" }),
      ).toBe(true);
      expect(
        await isExecuted({ client, tableName, timestamp: "20231204090000" }),
      ).toBe(true);
    });
  });

  describe("acquireLock", () => {
    // Happy path

    it("acquires lock when none exists", async () => {
      // Act
      await acquireLock(client, tableName);

      // Assert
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

    // Validation failures

    it("fails when lock already held", async () => {
      // Arrange
      await acquireLock(client, tableName);

      // Act & Assert
      await expect(acquireLock(client, tableName)).rejects.toThrow(
        "Migration lock already held",
      );
    });
  });

  describe("releaseLock", () => {
    // Happy path

    it("releases existing lock", async () => {
      // Arrange
      await acquireLock(client, tableName);

      // Act
      await releaseLock(client, tableName);

      // Assert
      const result = await client.send(
        new GetCommand({ TableName: tableName, Key: { PK: "LOCK" } }),
      );
      expect(result.Item).toBeUndefined();
    });

    it("succeeds when lock does not exist", async () => {
      await expect(releaseLock(client, tableName)).resolves.not.toThrow();
    });
  });
});
