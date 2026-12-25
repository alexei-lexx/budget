#!/usr/bin/env ts-node

import {
  DeleteTableCommand,
  ListTablesCommand,
} from "@aws-sdk/client-dynamodb";
import { tableDefinitions, tableExists } from "../db/table-definitions";
import { resolveDynClient } from "../dependencies/db";

const client = resolveDynClient();

async function waitForTableDeletion(
  tableName: string,
  maxWaitTimeMs = 30000,
): Promise<void> {
  const startTime = Date.now();
  const pollInterval = 1000;

  while (Date.now() - startTime < maxWaitTimeMs) {
    if (!(await tableExists(client, tableName))) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, pollInterval));
  }

  throw new Error(
    `Table ${tableName} deletion timed out after ${maxWaitTimeMs}ms`,
  );
}

async function dropTables() {
  console.log("Dropping tables...");

  for (const tableDefinition of tableDefinitions) {
    if (!(await tableExists(client, tableDefinition.TableName))) {
      console.log(`${tableDefinition.TableName} does not exist (skipping)`);
      continue;
    }

    try {
      console.log(`Deleting ${tableDefinition.TableName}...`);
      await client.send(
        new DeleteTableCommand({ TableName: tableDefinition.TableName }),
      );
      await waitForTableDeletion(tableDefinition.TableName);
      console.log(`Deleted ${tableDefinition.TableName}`);
    } catch (error) {
      console.error(`Failed to delete ${tableDefinition.TableName}:`, error);
      throw error;
    }
  }

  console.log("Done!");
}

async function main() {
  try {
    await client.send(new ListTablesCommand({}));
    await dropTables();
  } catch (error: unknown) {
    console.error("DynamoDB connection failed:", error);
    console.log("Make sure DynamoDB Local is running: npm run db:start");
    process.exit(1);
  }
}

if (import.meta.main) {
  main();
}
