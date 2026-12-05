import { faker } from "@faker-js/faker";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { TrendPresetRepository } from "../ports/trend-preset-repository";
import { fakeTrendPreset } from "../utils/test-utils/models/trend-preset-fakes";
import { createMockTrendPresetRepository } from "../utils/test-utils/repositories/trend-preset-repository-mocks";
import { fakeCreateTrendPresetServiceInput } from "../utils/test-utils/services/trend-preset-service-fakes";
import { TrendPresetService } from "./trend-preset-service";

describe("TrendPresetService", () => {
  let trendPresetRepository: Mocked<TrendPresetRepository>;
  let service: TrendPresetService;

  const userId = faker.string.uuid();

  beforeEach(() => {
    trendPresetRepository = createMockTrendPresetRepository();
    service = new TrendPresetService(trendPresetRepository);
  });

  describe("getTrendPresetsByUser", () => {
    // Happy path

    it("returns user's trend presets", async () => {
      // Arrange
      const trendPresets = [
        fakeTrendPreset({ userId }),
        fakeTrendPreset({ userId }),
      ];
      trendPresetRepository.findManyByUserId.mockResolvedValue(trendPresets);

      // Act
      const result = await service.getTrendPresetsByUser(userId);

      // Assert
      expect(result).toEqual(Result.succeed(trendPresets));
      expect(trendPresetRepository.findManyByUserId).toHaveBeenCalledWith(
        userId,
      );
    });
  });

  describe("createTrendPreset", () => {
    // Happy path

    it("creates and returns new trend preset", async () => {
      // Arrange
      const input = fakeCreateTrendPresetServiceInput({
        periodUnit: "MONTH",
        lookback: 6,
        currency: "EUR",
        categoryIds: ["category-1"],
      });

      // Act
      const result = await service.createTrendPreset(userId, input);

      // Assert
      expect(result).toEqual(
        Result.succeed(
          expect.objectContaining({
            userId,
            periodUnit: "MONTH",
            lookback: 6,
            currency: "EUR",
            categoryIds: ["category-1"],
          }),
        ),
      );
      expect(trendPresetRepository.create).toHaveBeenCalledTimes(1);

      const created = trendPresetRepository.create.mock.calls[0]?.[0];
      expect(created?.userId).toBe(userId);
      expect(created?.periodUnit).toBe("MONTH");
      expect(created?.lookback).toBe(6);
      expect(created?.currency).toBe("EUR");
      expect(created?.categoryIds).toEqual(["category-1"]);
    });

    // Validation failures

    it("fails when model invariant is violated", async () => {
      // Arrange
      // Out-of-range lookback triggers ModelError, which the service must expose as failure
      const input = fakeCreateTrendPresetServiceInput({ lookback: 25 });

      // Act
      const result = await service.createTrendPreset(userId, input);

      // Assert
      expect(result).toEqual(
        Result.fail("Lookback must be a whole number from 1 to 24"),
      );
      expect(trendPresetRepository.create).not.toHaveBeenCalled();
    });

    // Dependency failures

    it("rethrows error from repository", async () => {
      // Arrange
      const input = fakeCreateTrendPresetServiceInput();
      // Repository fails unexpectedly
      const error = new Error("Repository failure");
      trendPresetRepository.create.mockRejectedValue(error);

      // Act & Assert
      await expect(service.createTrendPreset(userId, input)).rejects.toThrow(
        error,
      );
    });
  });

  describe("deleteTrendPreset", () => {
    // Happy path

    it("deletes trend preset", async () => {
      // Arrange
      const id = faker.string.uuid();

      // Act
      const result = await service.deleteTrendPreset(userId, id);

      // Assert
      expect(result).toEqual(Result.succeed(true));
      expect(trendPresetRepository.deleteOneById).toHaveBeenCalledWith({
        id,
        userId,
      });
    });
  });
});
