import { Migration, MigrationModule } from "./types";

/**
 * Parse migrations from migration modules
 *
 * Extracts migration metadata from the exports of migrations/index.ts.
 * Sorts migrations by timestamp (chronological order).
 *
 * @param migrationModules - Exports of migrations/index.ts, keyed by export name
 * @returns Array of migrations sorted by timestamp
 */
export function parseMigrationModules(
  migrationModules: Record<string, MigrationModule>,
): Migration[] {
  const migrations: Migration[] = [];

  for (const [key, module] of Object.entries(migrationModules)) {
    if (!key.startsWith("migration_")) {
      continue;
    }

    const timestamp = key.replace("migration_", "");

    migrations.push({
      timestamp,
      up: module.up,
    });
  }

  migrations.sort((a, b) => a.timestamp.localeCompare(b.timestamp));

  return migrations;
}
