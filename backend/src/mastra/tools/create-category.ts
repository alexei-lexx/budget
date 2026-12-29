import { createTool } from "@mastra/core/tools";
import { Result } from "effect";
import { z } from "zod";
import {
  categoryDtoSchema,
  toCategoryDto,
} from "../../agent-dtos/category-dto";
import { toToolOutput, toolOutputSchema } from "../../agent-dtos/tool-output";
import { CATEGORY_TYPES } from "../../models/category";
import { CategoryService } from "../../ports/services/category-service";
import { requestContextSchema } from "./request-context";

const inputSchema = z.object({
  excludeFromReports: z
    .boolean()
    .default(false)
    .describe(
      "Whether to exclude transactions in this category from financial reports.",
    ),
  name: z.string().describe("Category name"),
  type: z.enum(CATEGORY_TYPES).describe("Category type"),
});

export type CreateCategoryInput = z.infer<typeof inputSchema>;

const outputSchema = toolOutputSchema(categoryDtoSchema);

const description = `
Create a new category for the user.

Before calling, check the user's existing active (non-archived) categories.
If the requested name is a semantic near-variant of an existing active one
(pluralisation, typo, abbreviation, or synonym)
ask the user to confirm before creating.
Archived categories are not considered — reusing an archived category's name is not a duplicate.

Set excludeFromReports to true if the user wants transactions in this category
excluded from financial reports and spending/income calculations.
`.trim();

export const createCreateCategoryTool = ({
  categoryService,
}: {
  categoryService: CategoryService;
}) =>
  createTool({
    id: "create_category",
    description,
    inputSchema,
    outputSchema,
    requestContextSchema,
    execute: async (input, { requestContext }) => {
      const result = await categoryService.create({
        userId: requestContext.get("userId"),
        name: input.name,
        type: input.type,
        excludeFromReports: input.excludeFromReports,
      });

      return toToolOutput(Result.map(result, toCategoryDto));
    },
  });
