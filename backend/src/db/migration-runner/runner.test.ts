import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { executeMigrations } from "./executor";
import { runMigrations } from "./runner";
import { RunnerStatistics } from "./types";

vi.mock("./executor");

const mockExecuteMigrations = vi.mocked(executeMigrations);

describe("runMigrations", () => {
  const client = {} as DynamoDBClient;
  const tableName = "test-migrations-table";

  beforeEach(() => {
    vi.resetAllMocks();
    vi.stubEnv("MIGRATIONS_TABLE_NAME", tableName);

    // Suppress console output in tests
    vi.spyOn(console, "log").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  // Happy path

  it("executes migrations in timestamp order", async () => {
    // Arrange
    const up1 = async () => undefined;
    const up2 = async () => undefined;
    const stats: RunnerStatistics = {
      total: 2,
      executed: 2,
      skipped: 0,
      failed: 0,
      totalDurationMs: 0,
      results: [],
    };

    // Executes migrations and returns statistics
    mockExecuteMigrations.mockResolvedValue(stats);

    // Act
    const result = await runMigrations(
      {
        migration_20001011120000: { up: up2 },
        migration_20001010120000: { up: up1 },
      },
      client,
    );

    // Assert
    expect(result).toBe(stats);
    expect(mockExecuteMigrations).toHaveBeenCalledWith({
      client,
      migrations: [
        { timestamp: "20001010120000", up: up1 },
        { timestamp: "20001011120000", up: up2 },
      ],
      tableName,
    });
  });

  // Validation failures

  it("fails when MIGRATIONS_TABLE_NAME is empty", async () => {
    // Arrange
    const up = async () => undefined;

    // Simulates missing table name in environment
    vi.stubEnv("MIGRATIONS_TABLE_NAME", "");

    // Act
    const result = runMigrations({ migration_20001010120000: { up } }, client);

    // Assert
    await expect(result).rejects.toMatchObject({
      name: "MigrationRunnerError",
      code: "ENV_VAR_MISSING",
    });
    expect(mockExecuteMigrations).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails when migration execution fails", async () => {
    // Arrange
    const up = async () => undefined;
    const error = new Error("Execution failed");

    // Simulates failure inside executor
    mockExecuteMigrations.mockRejectedValue(error);

    // Act
    const result = runMigrations({ migration_20001010120000: { up } }, client);

    // Assert
    await expect(result).rejects.toBe(error);
  });
});
