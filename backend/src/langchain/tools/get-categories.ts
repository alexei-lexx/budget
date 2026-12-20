import { Result } from "effect";
import { tool } from "langchain";
import { z } from "zod";
import { toCategoryDto } from "../../agent-dtos/category-dto";
import { CategoryService } from "../../ports/services/category-service";
import { ENTITY_SCOPES } from "../../types/entity-scope";
import { agentContextSchema } from "../agents/agent-context";

const schema = z.object({
  scope: z
    .enum(ENTITY_SCOPES)
    .describe(
      "Which categories to retrieve: active (non-archived) only, archived only, all (both active and archived)",
    ),
});

export const createGetCategoriesTool = ({
  categoryService,
}: {
  categoryService: CategoryService;
}) =>
  tool(
    async ({ scope }, config) => {
      const userId = agentContextSchema.shape.userId.parse(
        config?.context?.userId,
      );
      const today = agentContextSchema.shape.today.parse(
        config?.context?.today,
      );
      const result = await categoryService.findManyWithKeywords({
        userId,
        scope,
        today,
      });

      if (Result.isFailure(result)) return Result.fail(result.failure);

      return Result.succeed(
        result.success.map(({ category, keywords }) => ({
          ...toCategoryDto(category),
          keywords,
        })),
      );
    },
    {
      name: "get_categories",
      description:
        "Get user categories filtered by scope. Each category includes keywords showing how similar transactions were previously categorised.",
      schema,
    },
  );
