#!/usr/bin/env ts-node

import {
  CreateTableCommand,
  ListTablesCommand,
  UpdateTimeToLiveCommand,
} from "@aws-sdk/client-dynamodb";
import { tableDefinitions, tableExists } from "../db/table-definitions";
import { resolveDynClient } from "../dependencies/db";

const client = resolveDynClient();

async function createTables() {
  console.log("Creating tables...");

  for (const tableDefinition of tableDefinitions) {
    if (await tableExists(client, tableDefinition.TableName)) {
      console.log(`${tableDefinition.TableName} already exists`);
    } else {
      await client.send(new CreateTableCommand(tableDefinition));
      console.log(`Created ${tableDefinition.TableName}`);

      if (tableDefinition.ttlAttribute) {
        await client.send(
          new UpdateTimeToLiveCommand({
            TableName: tableDefinition.TableName,
            TimeToLiveSpecification: {
              AttributeName: tableDefinition.ttlAttribute,
              Enabled: true,
            },
          }),
        );
        console.log(
          `Enabled TTL on ${tableDefinition.TableName} (${tableDefinition.ttlAttribute})`,
        );
      }
    }
  }

  console.log("Done!");
}

async function main() {
  try {
    await client.send(new ListTablesCommand({}));
    await createTables();
  } catch (error: unknown) {
    console.error("DynamoDB connection failed:", error);
    console.log("Make sure DynamoDB Local is running: npm run db:start");
    process.exit(1);
  }
}

if (import.meta.main) {
  main();
}
