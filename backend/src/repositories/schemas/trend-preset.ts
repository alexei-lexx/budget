import { z } from "zod";
import {
  LOOKBACK_MAX,
  LOOKBACK_MIN,
  type TrendPresetData,
} from "../../models/trend-preset";
import { toDateTimeString } from "../../types/date-time-string";
import { toId } from "../../types/id";
import { currencySchema } from "./currency";

export const trendPresetDataSchema = z.object({
  id: z.uuid().transform(toId),
  userId: z.uuid().transform(toId),
  periodUnit: z.enum(["MONTH", "WEEK"]),
  lookback: z.int().min(LOOKBACK_MIN).max(LOOKBACK_MAX),
  currency: currencySchema,
  categoryIds: z.array(z.uuid().transform(toId)),
  includeUncategorized: z.literal(true).optional(),
  createdAt: z.iso.datetime().transform(toDateTimeString),
}) satisfies z.ZodType<TrendPresetData>;
