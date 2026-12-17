import { TrendPreset } from "../../models/trend-preset";
import { Id } from "../../types/id";

export interface TrendPresetRepository {
  findManyByUserId(userId: Id): Promise<TrendPreset[]>;
  create(trendPreset: Readonly<TrendPreset>): Promise<void>;
  deleteOneById(selector: { id: Id; userId: Id }): Promise<void>;
}
