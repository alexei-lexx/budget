import { Result } from "effect";
import { tool } from "langchain";
import { Temporal } from "temporal-polyfill";
import { z } from "zod";
import { CategoryDto, toCategoryDto } from "../../agent-dtos/category-dto";
import { TransactionRepository } from "../../ports/repositories/transaction-repository";
import { CategoryService } from "../../ports/services/category-service";
import { toDateString } from "../../types/date-string";
import { ENTITY_SCOPES } from "../../types/entity-scope";
import { agentContextSchema } from "../agents/agent-context";

type CategoryData = CategoryDto & { keywords: string[] };

export const CATEGORY_HISTORY_LOOKBACK_DAYS = 90;
export const CATEGORY_HISTORY_MAX_KEYWORDS_PER_CATEGORY = 10;

const schema = z.object({
  scope: z
    .enum(ENTITY_SCOPES)
    .describe(
      "Which categories to retrieve: active (non-archived) only, archived only, all (both active and archived)",
    ),
});

export const createGetCategoriesTool = ({
  categoryService,
  transactionRepository,
}: {
  categoryService: CategoryService;
  transactionRepository: TransactionRepository;
}) =>
  tool(
    async ({ scope }, config) => {
      const userId = agentContextSchema.shape.userId.parse(
        config?.context?.userId,
      );
      const today = agentContextSchema.shape.today.parse(
        config?.context?.today,
      );
      const result = await categoryService.findMany(userId, {
        scope,
      });

      if (Result.isFailure(result)) return Result.fail(result.failure);

      const filteredCategories = result.success;

      if (filteredCategories.length === 0) {
        return Result.succeed([]);
      }

      const categoryDataList: CategoryData[] = filteredCategories.map(
        (category) => ({
          ...toCategoryDto(category),
          keywords: [],
        }),
      );

      // Enrich with recent transaction descriptions
      const todayPlainDate = Temporal.PlainDate.from(today);
      const lookbackPlainDate = todayPlainDate.subtract({
        days: CATEGORY_HISTORY_LOOKBACK_DAYS,
      });

      const transactions = await transactionRepository.findManyByUserId(
        userId,
        {
          dateAfter: toDateString(lookbackPlainDate.toString()),
          dateBefore: toDateString(todayPlainDate.toString()),
        },
      );

      const categoryIdSet = new Set(
        categoryDataList.map((category) => category.id),
      );
      const keywordsByCategory = new Map<string, Set<string>>();

      for (const transaction of transactions) {
        const { categoryId, description } = transaction;

        if (!categoryId || !description || !categoryIdSet.has(categoryId)) {
          continue;
        }

        if (!keywordsByCategory.has(categoryId)) {
          keywordsByCategory.set(categoryId, new Set());
        }

        const keywords = keywordsByCategory.get(categoryId);
        if (keywords) {
          if (keywords.size < CATEGORY_HISTORY_MAX_KEYWORDS_PER_CATEGORY) {
            keywords.add(description);
          }
        }
      }

      const enrichedCategoryDataList = categoryDataList.map((category) => ({
        ...category,
        keywords: Array.from(keywordsByCategory.get(category.id) || []),
      }));

      return Result.succeed(enrichedCategoryDataList);
    },
    {
      name: "get_categories",
      description:
        "Get user categories filtered by scope. Each category includes keywords showing how similar transactions were previously categorised.",
      schema,
    },
  );
