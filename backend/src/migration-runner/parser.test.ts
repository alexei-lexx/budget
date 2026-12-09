import { describe, expect, it } from "vitest";
import { parseMigrationModules } from "./parser";

describe("parseMigrationModules", () => {
  // Happy path

  it("returns migrations sorted by timestamp", () => {
    // Arrange
    const migrationModules = {
      migration_20001012595959: { up: async () => undefined },
      migration_20001010595959: { up: async () => undefined },
      migration_20001011595959: { up: async () => undefined },
    };

    // Act
    const migrations = parseMigrationModules(migrationModules);

    // Assert
    expect(migrations).toEqual([
      {
        timestamp: "20001010595959",
        up: migrationModules.migration_20001010595959.up,
      },
      {
        timestamp: "20001011595959",
        up: migrationModules.migration_20001011595959.up,
      },
      {
        timestamp: "20001012595959",
        up: migrationModules.migration_20001012595959.up,
      },
    ]);
  });

  it("skips modules whose key does not start with migration_", () => {
    // Arrange
    const migrationModules = {
      migration_20001010595959: { up: async () => undefined },
      helper_20001011595959: { up: async () => undefined },
    };

    // Act
    const migrations = parseMigrationModules(migrationModules);

    // Assert
    expect(migrations.map((migration) => migration.timestamp)).toEqual([
      "20001010595959",
    ]);
  });

  it("returns empty array for empty input", () => {
    expect(parseMigrationModules({})).toEqual([]);
  });
});
