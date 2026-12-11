import { runMigrations } from "../migration-runner";
import * as migrations from "../migrations";
import { createDynamoDBClient } from "../utils/dynamodb-client";

/**
 * Local migration script
 *
 * Runs migrations against local DynamoDB instance.
 *
 * Usage: npm run migrate
 */
async function main(): Promise<void> {
  const client = createDynamoDBClient();

  try {
    const stats = await runMigrations(migrations, client);

    if (stats.failed > 0) {
      console.error("\nMigrations failed");
      process.exit(1);
    }

    console.log("\nMigrations completed successfully");
    process.exit(0);
  } catch (error) {
    console.error("\nMigration error:", error);
    process.exit(1);
  }
}

main();
