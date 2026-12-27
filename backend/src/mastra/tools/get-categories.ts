import { createTool } from "@mastra/core/tools";
import { Result } from "effect";
import { z } from "zod";
import {
  categoryDtoSchema,
  toCategoryDto,
} from "../../agent-dtos/category-dto";
import { toToolOutput, toolOutputSchema } from "../../agent-dtos/tool-output";
import { CategoryService } from "../../ports/services/category-service";
import { toDateString } from "../../types/date-string";
import { ENTITY_SCOPES } from "../../types/entity-scope";
import { requestContextSchema } from "./request-context";

const inputSchema = z.object({
  scope: z
    .enum(ENTITY_SCOPES)
    .describe(
      "Which categories to retrieve: active (non-archived) only, archived only, all (both active and archived)",
    ),
});

const outputSchema = toolOutputSchema(
  z.array(categoryDtoSchema.extend({ keywords: z.array(z.string()) })),
);

export const createGetCategoriesTool = ({
  categoryService,
}: {
  categoryService: CategoryService;
}) =>
  createTool({
    id: "get_categories",
    description:
      "Get user categories filtered by scope. Each category includes keywords showing how similar transactions were previously categorised.",
    inputSchema,
    outputSchema,
    // The service needs the current date to find keywords.
    requestContextSchema: requestContextSchema.extend({
      today: z.iso.date().transform(toDateString),
    }),
    execute: async ({ scope }, { requestContext }) => {
      const userId = requestContext.get("userId");
      const today = requestContext.get("today");

      const result = await categoryService.findManyWithKeywords({
        userId,
        scope,
        today,
      });

      return toToolOutput(
        Result.map(result, (items) =>
          items.map(({ category, keywords }) => ({
            ...toCategoryDto(category),
            keywords,
          })),
        ),
      );
    },
  });
