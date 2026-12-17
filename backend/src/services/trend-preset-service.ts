import { Result } from "effect";
import { ModelError } from "../models/model-error";
import { TrendPreset } from "../models/trend-preset";
import { TrendPresetRepository } from "../ports/repositories/trend-preset-repository";
import {
  CreateTrendPresetServiceInput,
  TrendPresetService,
} from "../ports/services/trend-preset-service";
import { Id } from "../types/id";

/**
 * Manages a user's saved Trends filter presets.
 */
export class TrendPresetServiceImpl implements TrendPresetService {
  constructor(private trendPresetRepository: TrendPresetRepository) {}

  async findMany(userId: Id): Promise<Result.Result<TrendPreset[], string>> {
    const trendPresets =
      await this.trendPresetRepository.findManyByUserId(userId);

    return Result.succeed(trendPresets);
  }

  async create(
    userId: Id,
    input: CreateTrendPresetServiceInput,
  ): Promise<Result.Result<TrendPreset, string>> {
    const trendPresetResult = Result.try({
      try: () => TrendPreset.create({ userId, ...input }),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(trendPresetResult)) return trendPresetResult;

    const trendPreset = trendPresetResult.success;
    await this.trendPresetRepository.create(trendPreset);
    return Result.succeed(trendPreset);
  }

  async delete(userId: Id, id: Id): Promise<Result.Result<boolean, string>> {
    await this.trendPresetRepository.deleteOneById({ id, userId });
    return Result.succeed(true);
  }
}
