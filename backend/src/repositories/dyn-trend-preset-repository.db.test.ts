import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";
import { TrendPreset } from "../models/trend-preset";
import { fakeCreateTrendPresetInput } from "../test-utils/models/trend-preset-fakes";
import { createMockLogger } from "../test-utils/providers/logger-mocks";
import { generateId } from "../types/id";
import { createDynamoDBClient } from "../utils/dynamodb-client";
import { truncateTable } from "../utils/dynamodb-helpers";
import { requireEnv } from "../utils/require-env";
import { DynTrendPresetRepository } from "./dyn-trend-preset-repository";

describe("DynTrendPresetRepository", () => {
  let repository: DynTrendPresetRepository;
  const userId = generateId();
  const tableName = requireEnv("TREND_PRESETS_TABLE_NAME");
  const client = DynamoDBDocumentClient.from(createDynamoDBClient());

  beforeAll(async () => {
    repository = new DynTrendPresetRepository({
      documentClient: client,
      logger: createMockLogger(),
      tableName,
    });
  });

  beforeEach(async () => {
    // Clean up trend presets table before each test
    await truncateTable({
      client,
      tableName,
      keySchema: {
        partitionKey: "userId",
        sortKey: "id",
      },
    });
  });

  describe("findManyByUserId", () => {
    // Happy path

    it("does not return trend presets from other users", async () => {
      // Arrange
      const otherUserId = generateId();
      await repository.create(
        TrendPreset.create(fakeCreateTrendPresetInput({ userId })),
      );
      await repository.create(
        TrendPreset.create(fakeCreateTrendPresetInput({ userId: otherUserId })),
      );

      // Act
      const result = await repository.findManyByUserId(userId);

      // Assert
      expect(result).toHaveLength(1);
      expect(result[0]?.userId).toBe(userId);
    });
  });

  describe("create", () => {
    // Happy path

    it("persists trend preset", async () => {
      // Arrange
      const trendPreset = TrendPreset.create(
        fakeCreateTrendPresetInput({ userId }),
      );

      // Act
      const result = await repository.create(trendPreset);

      // Assert
      expect(result).toBeUndefined();

      const stored = await repository.findManyByUserId(userId);
      expect(stored).toHaveLength(1);
      expect(stored[0]?.toData()).toEqual(trendPreset.toData());
    });
  });

  describe("deleteOneById", () => {
    // Happy path

    it("removes trend preset", async () => {
      // Arrange
      const trendPreset = TrendPreset.create(
        fakeCreateTrendPresetInput({ userId }),
      );
      await repository.create(trendPreset);

      // Act
      await repository.deleteOneById({ id: trendPreset.id, userId });

      // Assert
      const stored = await repository.findManyByUserId(userId);
      expect(stored).toEqual([]);
    });

    it("does not remove another user's trend preset", async () => {
      // Arrange
      const otherUserId = generateId();
      const trendPreset = TrendPreset.create(
        fakeCreateTrendPresetInput({ userId: otherUserId }),
      );
      await repository.create(trendPreset);

      // Act
      await repository.deleteOneById({ id: trendPreset.id, userId });

      // Assert — row still owned by otherUserId
      const stored = await repository.findManyByUserId(otherUserId);
      expect(stored).toHaveLength(1);
    });

    it("does not throw when trend preset does not exist", async () => {
      // Act & Assert
      await expect(
        repository.deleteOneById({ id: generateId(), userId }),
      ).resolves.toBeUndefined();
    });
  });
});
