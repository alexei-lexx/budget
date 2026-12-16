import { z } from "zod";
import type { CategoryData } from "../../models/category";
import { CATEGORY_TYPES } from "../../models/category";
import { toDateTimeString } from "../../types/date-time-string";
import { toId } from "../../types/id";

export const categoryDataSchema = z.object({
  userId: z.uuid().transform(toId),
  id: z.uuid().transform(toId),
  name: z.string().min(1),
  type: z.enum(CATEGORY_TYPES),
  excludeFromReports: z.boolean(),
  isArchived: z.boolean(),
  version: z.int().nonnegative(),
  createdAt: z.iso.datetime().transform(toDateTimeString),
  updatedAt: z.iso.datetime().transform(toDateTimeString),
}) satisfies z.ZodType<CategoryData>;
