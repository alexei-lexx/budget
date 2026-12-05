import { Result } from "effect";
import { ModelError } from "../models/model-error";
import { CreateTrendPresetInput, TrendPreset } from "../models/trend-preset";
import { TrendPresetRepository } from "../ports/trend-preset-repository";

export type CreateTrendPresetServiceInput = Omit<
  CreateTrendPresetInput,
  "userId"
>;

/**
 * Manages a user's saved Trends filter presets.
 */
export class TrendPresetService {
  constructor(private trendPresetRepository: TrendPresetRepository) {}

  async getTrendPresetsByUser(
    userId: string,
  ): Promise<Result.Result<TrendPreset[], string>> {
    const trendPresets =
      await this.trendPresetRepository.findManyByUserId(userId);

    return Result.succeed(trendPresets);
  }

  async createTrendPreset(
    userId: string,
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

  async deleteTrendPreset(
    userId: string,
    id: string,
  ): Promise<Result.Result<boolean, string>> {
    await this.trendPresetRepository.deleteOneById({ id, userId });
    return Result.succeed(true);
  }
}
