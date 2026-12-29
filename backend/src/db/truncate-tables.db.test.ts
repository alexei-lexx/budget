import { DeleteCommand, PutCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { afterEach, describe, expect, it } from "vitest";
import { resolveDynDocumentClient } from "../dependencies/db";
import { generateId } from "../types/id";
import { requireEnv } from "../utils/require-env";
import { truncateApplicationTables } from "./truncate-tables";

describe("truncateApplicationTables", () => {
  const client = resolveDynDocumentClient();
  const migrationsTableName = requireEnv("MIGRATIONS_TABLE_NAME");
  const migrationKey = { PK: "20231203120000" };

  afterEach(async () => {
    await client.send(
      new DeleteCommand({ TableName: migrationsTableName, Key: migrationKey }),
    );
  });

  // Happy path

  it("clears all application tables", async () => {
    // Arrange
    const userId = generateId();
    const itemsByTableName = {
      [requireEnv("ACCOUNTS_TABLE_NAME")]: { userId, id: generateId() },
      [requireEnv("CATEGORIES_TABLE_NAME")]: { userId, id: generateId() },
      [requireEnv("CHAT_MESSAGES_TABLE_NAME")]: {
        userId,
        sessionSortKey: generateId(),
      },
      [requireEnv("MASTRA_MEMORY_TABLE_NAME")]: {
        pk: generateId(),
        sk: generateId(),
      },
      [requireEnv("TELEGRAM_BOTS_TABLE_NAME")]: { userId, id: generateId() },
      [requireEnv("TRANSACTIONS_TABLE_NAME")]: { userId, id: generateId() },
      [requireEnv("TREND_PRESETS_TABLE_NAME")]: { userId, id: generateId() },
      [requireEnv("USERS_TABLE_NAME")]: { id: userId },
    };
    for (const [tableName, item] of Object.entries(itemsByTableName)) {
      await client.send(new PutCommand({ TableName: tableName, Item: item }));
    }

    // Act
    await truncateApplicationTables(client);

    // Assert
    const nonEmptyTableNames: string[] = [];
    for (const tableName of Object.keys(itemsByTableName)) {
      const { Count } = await client.send(
        new ScanCommand({ TableName: tableName }),
      );
      if (Count !== 0) {
        nonEmptyTableNames.push(tableName);
      }
    }
    expect(nonEmptyTableNames).toEqual([]);
  });

  it("keeps migrations table", async () => {
    // Arrange
    await client.send(
      new PutCommand({ TableName: migrationsTableName, Item: migrationKey }),
    );

    // Act
    await truncateApplicationTables(client);

    // Assert
    const { Items } = await client.send(
      new ScanCommand({ TableName: migrationsTableName }),
    );
    expect(Items).toContainEqual(migrationKey);
  });
});
