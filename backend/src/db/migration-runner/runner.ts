import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { executeMigrations } from "./executor";
import { MigrationRunnerError } from "./migration-runner-error";
import { parseMigrationModules } from "./parser";
import { MigrationModule, RunnerStatistics } from "./types";

/**
 * Run all pending migrations
 *
 * Process:
 * 1. Validate environment
 * 2. Parse migrations from migration modules
 * 3. Execute migrations via executeMigrations
 *
 * @param migrationModules - Exports of migrations/index.ts, keyed by export name
 * @param client - DynamoDB client configured for target environment
 * @returns Statistics about migration execution
 * @throws MigrationRunnerError if environment is invalid or execution fails
 */
export async function runMigrations(
  migrationModules: Record<string, MigrationModule>,
  client: DynamoDBClient,
): Promise<RunnerStatistics> {
  const tableName = process.env["MIGRATIONS_TABLE_NAME"];

  if (!tableName) {
    throw new MigrationRunnerError({
      message: "MIGRATIONS_TABLE_NAME environment variable not set",
      code: "ENV_VAR_MISSING",
    });
  }

  console.log("Parsing migrations...");
  const migrations = parseMigrationModules(migrationModules);

  return executeMigrations({ client, migrations, tableName });
}
