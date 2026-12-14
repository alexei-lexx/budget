import { Result } from "effect";
import { tool } from "langchain";
import { z } from "zod";
import { toCategoryDto } from "../../agent-dtos/category-dto";
import { CATEGORY_TYPES } from "../../models/category";
import { CategoryService } from "../../services/category-service";
import { agentContextSchema } from "../agents/agent-context";

const schema = z.object({
  excludeFromReports: z
    .boolean()
    .default(false)
    .describe(
      "Whether to exclude transactions in this category from financial reports.",
    ),
  name: z.string().describe("Category name"),
  type: z.enum(CATEGORY_TYPES).describe("Category type"),
});

export type CreateCategoryInput = z.infer<typeof schema>;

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
}) => {
  return tool(
    async (input, config) => {
      const userId = agentContextSchema.shape.userId.parse(
        config?.context?.userId,
      );

      const result = await categoryService.createCategory({
        userId,
        name: input.name,
        type: input.type,
        excludeFromReports: input.excludeFromReports,
      });

      return Result.map(result, toCategoryDto);
    },
    {
      name: "create_category",
      description,
      schema,
    },
  );
};
