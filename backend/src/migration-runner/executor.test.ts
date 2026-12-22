import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// Mock the operations modules
vi.mock("./migrations-table");

import { executeMigrations } from "./executor";
import {
  acquireLock,
  isExecuted,
  markExecuted,
  releaseLock,
} from "./migrations-table";
import { Migration, MigrationFunction } from "./types";

const mockIsExecuted = vi.mocked(isExecuted);
const mockMarkExecuted = vi.mocked(markExecuted);
const mockAcquireLock = vi.mocked(acquireLock);
const mockReleaseLock = vi.mocked(releaseLock);

describe("executeMigrations", () => {
  let mockClient: DynamoDBClient;
  let mockDocClient: DynamoDBDocumentClient;
  const tableName = "test-migrations-table";

  beforeEach(() => {
    vi.clearAllMocks();

    // Mock clients
    // Empty objects are enough, because the tests mock every function that uses the clients.
    // A forgotten mock fails, because no real client sends a request.
    mockClient = {} as DynamoDBClient;
    mockDocClient = {} as DynamoDBDocumentClient;
    vi.spyOn(DynamoDBDocumentClient, "from").mockReturnValue(mockDocClient);

    // Default mock implementations
    mockAcquireLock.mockResolvedValue(undefined);
    mockReleaseLock.mockResolvedValue(undefined);
    mockIsExecuted.mockResolvedValue(false);
    mockMarkExecuted.mockResolvedValue(undefined);

    // Suppress console output in tests
    vi.spyOn(console, "log").mockImplementation(() => undefined);
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  // Happy path

  it("executes all pending migrations", async () => {
    // Arrange
    const migration1 = vi.fn<MigrationFunction>().mockResolvedValue(undefined);
    const migration2 = vi.fn<MigrationFunction>().mockResolvedValue(undefined);

    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: migration1,
      },
      {
        timestamp: "20231203130000",
        up: migration2,
      },
    ];

    // Act
    const stats = await executeMigrations({
      client: mockClient,
      migrations,
      tableName,
    });

    // Assert
    expect(stats.total).toBe(2);
    expect(stats.executed).toBe(2);
    expect(stats.skipped).toBe(0);
    expect(stats.failed).toBe(0);
    expect(stats.results).toHaveLength(2);
    expect(stats.results[0]?.executed).toBe(true);
    expect(stats.results[1]?.executed).toBe(true);
    expect(migration1).toHaveBeenCalledWith(mockClient);
    expect(migration2).toHaveBeenCalledWith(mockClient);
    expect(mockMarkExecuted).toHaveBeenCalledTimes(2);
  });

  it("skips already executed migrations", async () => {
    // Arrange
    const migration1 = vi.fn<MigrationFunction>().mockResolvedValue(undefined);
    const migration2 = vi.fn<MigrationFunction>().mockResolvedValue(undefined);

    // First migration is already in history
    mockIsExecuted.mockImplementation(async ({ timestamp }) => {
      return timestamp === "20231203120000";
    });

    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: migration1,
      },
      {
        timestamp: "20231203130000",
        up: migration2,
      },
    ];

    // Act
    const stats = await executeMigrations({
      client: mockClient,
      migrations,
      tableName,
    });

    // Assert
    expect(stats.total).toBe(2);
    expect(stats.executed).toBe(1);
    expect(stats.skipped).toBe(1);
    expect(stats.failed).toBe(0);
    expect(stats.results[0]?.executed).toBe(false);
    expect(stats.results[0]?.durationMs).toBe(0);
    expect(stats.results[1]?.executed).toBe(true);
    expect(migration1).not.toHaveBeenCalled();
    expect(migration2).toHaveBeenCalledWith(mockClient);
    expect(mockMarkExecuted).toHaveBeenCalledTimes(1);
  });

  it("executes empty migration list successfully", async () => {
    // Act
    const stats = await executeMigrations({
      client: mockClient,
      migrations: [],
      tableName,
    });

    // Assert
    expect(stats.total).toBe(0);
    expect(stats.executed).toBe(0);
    expect(stats.skipped).toBe(0);
    expect(stats.failed).toBe(0);
    expect(stats.results).toHaveLength(0);
  });

  it("acquires lock before executing migrations", async () => {
    // Arrange
    const migrationUp = vi.fn<MigrationFunction>().mockResolvedValue(undefined);

    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: migrationUp,
      },
    ];

    // Act
    await executeMigrations({
      client: mockClient,
      migrations,
      tableName,
    });

    // Assert
    expect(DynamoDBDocumentClient.from).toHaveBeenCalledWith(mockClient);
    expect(mockAcquireLock).toHaveBeenCalledBefore(migrationUp);
    expect(mockAcquireLock).toHaveBeenCalledWith(mockDocClient, tableName);
    expect(migrationUp).toHaveBeenCalledWith(mockClient);
  });

  it("releases lock after successful execution", async () => {
    // Arrange
    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: vi.fn<MigrationFunction>().mockResolvedValue(undefined),
      },
    ];

    // Act
    await executeMigrations({
      client: mockClient,
      migrations,
      tableName,
    });

    // Assert
    expect(mockReleaseLock).toHaveBeenCalledWith(mockDocClient, tableName);
  });

  it("tracks execution duration", async () => {
    // Arrange
    vi.useFakeTimers();

    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: vi.fn<MigrationFunction>(async () => {
          vi.advanceTimersByTime(250);
        }),
      },
    ];

    // Act
    const stats = await executeMigrations({
      client: mockClient,
      migrations,
      tableName,
    });

    // Assert
    expect(stats.totalDurationMs).toBe(250);
    expect(stats.results[0]?.durationMs).toBe(250);
  });

  it("records all results in order", async () => {
    // Arrange
    // Second migration is already in history
    mockIsExecuted.mockImplementation(async ({ timestamp }) => {
      return timestamp === "20231203130000";
    });

    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: vi.fn<MigrationFunction>().mockResolvedValue(undefined),
      },
      {
        timestamp: "20231203130000",
        up: vi.fn<MigrationFunction>().mockResolvedValue(undefined),
      },
      {
        timestamp: "20231203140000",
        up: vi.fn<MigrationFunction>().mockResolvedValue(undefined),
      },
    ];

    // Act
    const stats = await executeMigrations({
      client: mockClient,
      migrations,
      tableName,
    });

    // Assert
    expect(stats.results).toHaveLength(3);
    expect(stats.results[0]?.timestamp).toBe("20231203120000");
    expect(stats.results[0]?.executed).toBe(true);
    expect(stats.results[1]?.timestamp).toBe("20231203130000");
    expect(stats.results[1]?.executed).toBe(false);
    expect(stats.results[2]?.timestamp).toBe("20231203140000");
    expect(stats.results[2]?.executed).toBe(true);
  });

  // Dependency failures

  it("fails when migration fails", async () => {
    // Arrange
    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: vi
          .fn<MigrationFunction>()
          .mockRejectedValue(new Error("Database error")),
      },
    ];

    // Act & Assert
    await expect(
      executeMigrations({
        client: mockClient,
        migrations,
        tableName,
      }),
    ).rejects.toThrow("Migration 20231203120000 failed: Database error");
  });

  it("fails and releases lock when migration fails", async () => {
    // Arrange
    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: vi
          .fn<MigrationFunction>()
          .mockRejectedValue(new Error("Migration failed")),
      },
    ];

    // Act
    const result = executeMigrations({
      client: mockClient,
      migrations,
      tableName,
    });

    // Assert
    await expect(result).rejects.toThrow("Migration 20231203120000 failed");

    expect(mockReleaseLock).toHaveBeenCalledWith(mockDocClient, tableName);
  });

  it("fails without executing subsequent migrations", async () => {
    // Arrange
    const migration1 = vi
      .fn<MigrationFunction>()
      .mockRejectedValue(new Error("Failed"));
    const migration2 = vi.fn<MigrationFunction>().mockResolvedValue(undefined);

    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: migration1,
      },
      {
        timestamp: "20231203130000",
        up: migration2,
      },
    ];

    // Act
    const result = executeMigrations({
      client: mockClient,
      migrations,
      tableName,
    });

    // Assert
    await expect(result).rejects.toThrow();

    expect(migration1).toHaveBeenCalled();
    expect(migration2).not.toHaveBeenCalled();
  });

  it("fails without marking migration as executed", async () => {
    // Arrange
    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: vi.fn<MigrationFunction>().mockRejectedValue(new Error("Failed")),
      },
    ];

    // Act
    const result = executeMigrations({
      client: mockClient,
      migrations,
      tableName,
    });

    // Assert
    await expect(result).rejects.toThrow();

    expect(mockMarkExecuted).not.toHaveBeenCalled();
  });

  it("fails without releasing lock when lock acquisition fails", async () => {
    // Arrange
    // Simulates lock held by another runner
    mockAcquireLock.mockRejectedValue(new Error("Lock already held"));

    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: vi.fn<MigrationFunction>().mockResolvedValue(undefined),
      },
    ];

    // Act
    const result = executeMigrations({
      client: mockClient,
      migrations,
      tableName,
    });

    // Assert
    await expect(result).rejects.toThrow("Migration runner failed");

    expect(mockReleaseLock).not.toHaveBeenCalled();
  });

  it("fails with migration error when lock release also fails", async () => {
    // Arrange
    // Simulates lock release failure after migration failure
    mockReleaseLock.mockRejectedValue(new Error("Release failed"));

    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: vi
          .fn<MigrationFunction>()
          .mockRejectedValue(new Error("Migration failed")),
      },
    ];

    // Act
    const result = executeMigrations({
      client: mockClient,
      migrations,
      tableName,
    });

    // Assert
    await expect(result).rejects.toThrow(
      "Migration 20231203120000 failed: Migration failed",
    );

    expect(mockReleaseLock).toHaveBeenCalledWith(mockDocClient, tableName);
  });

  it("returns statistics when lock release fails after success", async () => {
    // Arrange
    // Simulates lock release failure after successful migration
    mockReleaseLock.mockRejectedValue(new Error("Release failed"));

    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: vi.fn<MigrationFunction>().mockResolvedValue(undefined),
      },
    ];

    // Act
    const stats = await executeMigrations({
      client: mockClient,
      migrations,
      tableName,
    });

    // Assert
    expect(stats.executed).toBe(1);
    expect(stats.failed).toBe(0);
    expect(mockReleaseLock).toHaveBeenCalledWith(mockDocClient, tableName);
  });

  it("fails when history check fails", async () => {
    // Arrange
    // Simulates read failure on migrations table
    mockIsExecuted.mockRejectedValue(new Error("Read failed"));

    const migrationUp = vi.fn<MigrationFunction>().mockResolvedValue(undefined);

    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: migrationUp,
      },
    ];

    // Act
    const result = executeMigrations({
      client: mockClient,
      migrations,
      tableName,
    });

    // Assert
    await expect(result).rejects.toThrow(
      "Migration 20231203120000 failed: Read failed",
    );

    expect(migrationUp).not.toHaveBeenCalled();
    expect(mockMarkExecuted).not.toHaveBeenCalled();
  });

  it("fails when history update fails after migration runs", async () => {
    // Arrange
    // Simulates write failure on migrations table
    mockMarkExecuted.mockRejectedValue(new Error("Write failed"));

    const migrationUp = vi.fn<MigrationFunction>().mockResolvedValue(undefined);

    const migrations: Migration[] = [
      {
        timestamp: "20231203120000",
        up: migrationUp,
      },
    ];

    // Act
    const result = executeMigrations({
      client: mockClient,
      migrations,
      tableName,
    });

    // Assert
    await expect(result).rejects.toThrow(
      "Migration 20231203120000 failed: Write failed",
    );

    expect(migrationUp).toHaveBeenCalledWith(mockClient);
    expect(mockMarkExecuted).toHaveBeenCalledWith({
      client: mockDocClient,
      tableName,
      timestamp: "20231203120000",
    });
  });
});
