import { z } from "zod";
import { CATEGORY_TYPES, Category } from "../models/category";

export const categoryDtoSchema = z.object({
  excludeFromReports: z.boolean(),
  id: z.string(),
  isArchived: z.boolean(),
  name: z.string(),
  type: z.enum(CATEGORY_TYPES),
});

export type CategoryDto = z.infer<typeof categoryDtoSchema>;

export const toCategoryDto = (category: Category): CategoryDto => ({
  excludeFromReports: category.excludeFromReports,
  id: category.id,
  isArchived: category.isArchived,
  name: category.name,
  type: category.type,
});
