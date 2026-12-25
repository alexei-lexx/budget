import { runMigrations } from "../db/migration-runner";
import * as migrations from "../db/migrations";
import { resolveDynClient } from "../dependencies/db";

/**
 * Local migration script
 *
 * Runs migrations against local DynamoDB instance.
 *
 * Usage: npm run migrate
 */
async function main(): Promise<void> {
  const client = resolveDynClient();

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
