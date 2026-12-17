import { Result } from "effect";
import { CreateTrendPresetInput, TrendPreset } from "../../models/trend-preset";
import { Id } from "../../types/id";

export type CreateTrendPresetServiceInput = Omit<
  CreateTrendPresetInput,
  "userId"
>;

export interface TrendPresetService {
  findMany(userId: Id): Promise<Result.Result<TrendPreset[], string>>;
  create(
    userId: Id,
    input: CreateTrendPresetServiceInput,
  ): Promise<Result.Result<TrendPreset, string>>;
  delete(userId: Id, id: Id): Promise<Result.Result<boolean, string>>;
}
