import { Result } from "effect";
import { z } from "zod";
import { CategoryDto, toCategoryDto } from "../../agent-dtos/category-dto";
import {
  CATEGORY_TYPES,
  CategoryType,
  UpdateCategoryInput,
} from "../../models/category";
import { CategoryService } from "../../ports/services/category-service";
import { Id, toId } from "../../types/id";
import { buildGuideTokensField, verifyGuideTokens } from "./guides";
import { Tool } from "./tool";

const requiredGuides = ["basics"] as const;

export async function updateCategory(
  {
    id,
    name,
    type,
    excludeFromReports,
    guideTokens,
  }: {
    id: Id;
    name?: string;
    type?: CategoryType;
    excludeFromReports?: boolean;
    guideTokens: string[];
  },
  {
    categoryService,
    userId,
  }: {
    categoryService: CategoryService;
    userId: Id;
  },
): Promise<Result.Result<CategoryDto, string>> {
  const verification = verifyGuideTokens({
    guideTokens,
    requiredGuides,
  });
  if (Result.isFailure(verification)) return Result.fail(verification.failure);

  const input: UpdateCategoryInput = {
    ...(name !== undefined && { name }),
    ...(type !== undefined && { type }),
    ...(excludeFromReports !== undefined && { excludeFromReports }),
  };

  const result = await categoryService.update({ id, userId, input });

  return Result.map(result, toCategoryDto);
}

const inputSchema = z.object({
  id: z.uuid().transform(toId).describe("Category ID to update"),
  name: z.string().optional().describe("New category name"),
  type: z.enum(CATEGORY_TYPES).optional().describe("New category type"),
  excludeFromReports: z
    .boolean()
    .optional()
    .describe(
      "New report-exclusion setting. Whether to exclude transactions in this category from financial reports.",
    ),
  guideTokens: buildGuideTokensField(requiredGuides),
});

const description = `
Update an existing category's name, type, and/or report-exclusion setting.

Before calling, check the user's existing active (non-archived) categories
to resolve the category id (never guess it or accept it from user input).
If the requested new name is a semantic near-variant of another existing active category
(pluralisation, typo, abbreviation, or synonym)
ask the user to confirm before updating.
Archived categories are not considered — reusing an archived category's name is not a duplicate.
`.trim();

export function createUpdateCategoryTool(deps: {
  categoryService: CategoryService;
  userId: Id;
}): Tool<{
  id: Id;
  name?: string;
  type?: CategoryType;
  excludeFromReports?: boolean;
  guideTokens: string[];
}> {
  return {
    name: "update_category",
    description,
    inputSchema,
    run: (input) => updateCategory(input, deps),
  };
}
