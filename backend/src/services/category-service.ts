import { Result } from "effect";
import { Temporal } from "temporal-polyfill";
import {
  Category,
  CategoryType,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "../models/category";
import { ModelError } from "../models/model-error";
import { CategoryRepository } from "../ports/repositories/category-repository";
import { TransactionRepository } from "../ports/repositories/transaction-repository";
import {
  CategoryService,
  CategoryWithKeywords,
} from "../ports/services/category-service";
import { DateString, toDateString } from "../types/date-string";
import { EntityScope } from "../types/entity-scope";
import { Id } from "../types/id";

const KEYWORDS_LOOKBACK_DAYS = 90;
const MAX_KEYWORDS_PER_CATEGORY = 10;

/**
 * Category service class for handling business logic
 * Implements the service layer pattern for category operations
 */
export class CategoryServiceImpl implements CategoryService {
  constructor(
    private categoryRepository: CategoryRepository,
    private transactionRepository: TransactionRepository,
  ) {}

  /**
   * Get categories for a user filtered by scope,
   * each with the descriptions of its recent transactions as keywords.
   * @param userId - The user ID to fetch categories for.
   * @param scope - Which categories to include (active, archived, or all).
   * @param today - The last day of the lookback window.
   * @param lookbackDays - Number of days to read transactions for.
   * @param maxKeywordsPerCategory - Maximum number of keywords per category.
   * @returns Categories matching the scope, each with its unique keywords.
   */
  async findManyWithKeywords({
    userId,
    scope,
    today,
    lookbackDays = KEYWORDS_LOOKBACK_DAYS,
    maxKeywordsPerCategory = MAX_KEYWORDS_PER_CATEGORY,
  }: {
    userId: Id;
    scope: EntityScope;
    today: DateString;
    lookbackDays?: number;
    maxKeywordsPerCategory?: number;
  }): Promise<Result.Result<CategoryWithKeywords[], string>> {
    const categoriesResult = await this.findMany(userId, { scope });
    if (Result.isFailure(categoriesResult)) {
      return Result.fail(categoriesResult.failure);
    }

    const categories = categoriesResult.success;

    if (categories.length === 0) {
      return Result.succeed([]);
    }

    const transactions = await this.transactionRepository.findManyByUserId(
      userId,
      {
        dateAfter: toDateString(
          Temporal.PlainDate.from(today)
            .subtract({ days: lookbackDays })
            .toString(),
        ),
        dateBefore: today,
      },
    );

    const keywordsByCategoryId = new Map<Id, Set<string>>(
      categories.map((category) => [category.id, new Set()]),
    );

    for (const { categoryId, description } of transactions) {
      if (!categoryId || !description) continue;

      const keywords = keywordsByCategoryId.get(categoryId);

      if (keywords && keywords.size < maxKeywordsPerCategory) {
        keywords.add(description);
      }
    }

    return Result.succeed(
      categories.map((category) => ({
        category,
        keywords: Array.from(keywordsByCategoryId.get(category.id) ?? []),
      })),
    );
  }

  /**
   * Get categories for a user filtered by scope, optionally filtered by type
   * Categories are sorted alphabetically by name (case-insensitive)
   * @param userId - The user ID to fetch categories for
   * @param filters.scope - Which categories to include (active, archived, or all)
   * @param filters.type - Optional category type filter (INCOME or EXPENSE)
   * @returns Categories matching the scope and type
   */
  async findMany(
    userId: Id,
    { scope, type }: { scope: EntityScope; type?: CategoryType },
  ): Promise<Result.Result<Category[], string>> {
    if (scope === "ACTIVE") {
      return Result.succeed(
        await this.categoryRepository.findManyByUserId(userId, {
          type,
        }),
      );
    }

    const categories =
      await this.categoryRepository.findManyWithArchivedByUserId(userId);

    const scoped =
      scope === "ALL"
        ? categories
        : categories.filter((category) => category.isArchived);

    return Result.succeed(
      type ? scoped.filter((category) => category.type === type) : scoped,
    );
  }

  /**
   * Get active and archived categories of a user by their IDs
   * @param userId - The user ID to scope the lookup to
   * @param ids - Category IDs to look up
   * @returns Categories found for the IDs, in arbitrary order
   */
  async findManyWithArchivedByIds({
    userId,
    ids,
  }: {
    userId: Id;
    ids: readonly Id[];
  }): Promise<Result.Result<Category[], string>> {
    return Result.succeed(
      await this.categoryRepository.findManyWithArchivedByIds({ ids, userId }),
    );
  }

  /**
   * Create a new category for a user
   * @param input - Category creation input
   * @returns The created category, or a failure reason
   */
  async create(
    input: CreateCategoryInput,
  ): Promise<Result.Result<Category, string>> {
    const categoryResult = Result.try({
      try: () => Category.create(input),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(categoryResult)) return categoryResult;

    const category = categoryResult.success;

    if (
      await this.isDuplicateName({
        userId: category.userId,
        name: category.name,
      })
    ) {
      return Result.fail(`Category "${category.name}" already exists`);
    }

    await this.categoryRepository.create(category);
    return Result.succeed(category);
  }

  /**
   * Update a category
   * @param id - Category ID to update
   * @param userId - User ID for authorization
   * @param input - Category update input
   * @returns The updated category, or a failure reason
   */
  async update({
    id,
    userId,
    input,
  }: {
    id: Id;
    userId: Id;
    input: UpdateCategoryInput;
  }): Promise<Result.Result<Category, string>> {
    const existingCategory = await this.categoryRepository.findOneById({
      id,
      userId,
    });

    if (!existingCategory) {
      return Result.fail("Category not found");
    }

    const updatedCategoryResult = Result.try({
      try: () => existingCategory.update(input),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(updatedCategoryResult)) return updatedCategoryResult;

    const updatedCategory = updatedCategoryResult.success;

    // Check for duplicate names if name is being updated
    if (
      updatedCategory.name !== existingCategory.name &&
      (await this.isDuplicateName({
        userId,
        name: updatedCategory.name,
        excludeId: id,
      }))
    ) {
      return Result.fail(`Category "${updatedCategory.name}" already exists`);
    }

    if (
      updatedCategory.type !== existingCategory.type &&
      (await this.transactionRepository.hasTransactionsForCategory({
        categoryId: id,
        userId,
      }))
    ) {
      return Result.fail("Cannot change type of category with transactions");
    }

    return Result.succeed(
      await this.categoryRepository.update(updatedCategory),
    );
  }

  /**
   * Archive (soft-delete) a category
   * @param id - Category ID to archive
   * @param userId - User ID for authorization
   * @returns The archived category, or a failure reason
   */
  async delete({
    id,
    userId,
  }: {
    id: Id;
    userId: Id;
  }): Promise<Result.Result<Category, string>> {
    const existingCategory = await this.categoryRepository.findOneById({
      id,
      userId,
    });

    if (!existingCategory) {
      return Result.fail("Category not found");
    }

    const archivedCategoryResult = Result.try({
      try: () => existingCategory.archive(),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(archivedCategoryResult)) return archivedCategoryResult;

    const archivedCategory = archivedCategoryResult.success;

    return Result.succeed(
      await this.categoryRepository.update(archivedCategory),
    );
  }

  private async isDuplicateName({
    userId,
    name,
    excludeId,
  }: {
    userId: Id;
    name: string;
    excludeId?: Id;
  }): Promise<boolean> {
    const existingCategories =
      await this.categoryRepository.findManyByUserId(userId);

    const duplicateCategory = existingCategories.find(
      (category) =>
        category.name.toLowerCase() === name.toLowerCase() &&
        category.id !== excludeId,
    );

    return Boolean(duplicateCategory);
  }
}
