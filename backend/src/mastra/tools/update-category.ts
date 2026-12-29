import { createTool } from "@mastra/core/tools";
import { Result } from "effect";
import { z } from "zod";
import {
  categoryDtoSchema,
  toCategoryDto,
} from "../../agent-dtos/category-dto";
import { toToolOutput, toolOutputSchema } from "../../agent-dtos/tool-output";
import {
  CATEGORY_TYPES,
  UpdateCategoryInput as UpdateCategoryServiceInput,
} from "../../models/category";
import { CategoryService } from "../../ports/services/category-service";
import { toId } from "../../types/id";
import { requestContextSchema } from "./request-context";

const inputSchema = z
  .object({
    id: z.uuid().transform(toId).describe("Category ID to update"),
    excludeFromReports: z
      .boolean()
      .optional()
      .describe(
        "New report-exclusion setting. Whether to exclude transactions in this category from financial reports.",
      ),
    name: z.string().optional().describe("New category name"),
    type: z.enum(CATEGORY_TYPES).optional().describe("New category type"),
  })
  .strict();

export type UpdateCategoryInput = z.infer<typeof inputSchema>;

const outputSchema = toolOutputSchema(categoryDtoSchema);

const description = `
Update an existing category's name, type, and/or report-exclusion setting.

Before calling, check the user's existing active (non-archived) categories
to resolve the category id (never guess it or accept it from user input).
If the requested new name is a semantic near-variant of another existing active category
(pluralisation, typo, abbreviation, or synonym)
ask the user to confirm before updating.
Archived categories are not considered — reusing an archived category's name is not a duplicate.

Set excludeFromReports to control whether transactions in this category
are excluded from financial reports and spending/income calculations.
`.trim();

export const createUpdateCategoryTool = ({
  categoryService,
}: {
  categoryService: CategoryService;
}) =>
  createTool({
    id: "update_category",
    description,
    inputSchema,
    outputSchema,
    requestContextSchema,
    execute: async (input, { requestContext }) => {
      const serviceInput: UpdateCategoryServiceInput = {
        ...(input.excludeFromReports !== undefined && {
          excludeFromReports: input.excludeFromReports,
        }),
        ...(input.name !== undefined && { name: input.name }),
        ...(input.type !== undefined && { type: input.type }),
      };

      const result = await categoryService.update({
        id: input.id,
        userId: requestContext.get("userId"),
        input: serviceInput,
      });

      return toToolOutput(Result.map(result, toCategoryDto));
    },
  });
