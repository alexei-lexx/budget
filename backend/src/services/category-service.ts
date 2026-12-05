import { Result } from "effect";
import {
  Category,
  CategoryType,
  CreateCategoryInput,
  UpdateCategoryInput,
} from "../models/category";
import { ModelError } from "../models/model-error";
import { CategoryRepository } from "../ports/category-repository";
import { TransactionRepository } from "../ports/transaction-repository";
import { EntityScope } from "../types/entity-scope";

export interface CategoryService {
  getCategoriesByUser(
    userId: string,
    filters: { scope: EntityScope; type?: CategoryType },
  ): Promise<Result.Result<Category[], string>>;
  createCategory(
    input: CreateCategoryInput,
  ): Promise<Result.Result<Category, string>>;
  updateCategory(
    id: string,
    userId: string,
    input: UpdateCategoryInput,
  ): Promise<Result.Result<Category, string>>;
  deleteCategory(
    id: string,
    userId: string,
  ): Promise<Result.Result<Category, string>>;
}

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
   * Get categories for a user filtered by scope, optionally filtered by type
   * Categories are sorted alphabetically by name (case-insensitive)
   * @param userId - The user ID to fetch categories for
   * @param filters.scope - Which categories to include (active, archived, or all)
   * @param filters.type - Optional category type filter (INCOME or EXPENSE)
   * @returns Categories matching the scope and type
   */
  async getCategoriesByUser(
    userId: string,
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
   * Create a new category for a user
   * @param input - Category creation input
   * @returns The created category, or a failure reason
   */
  async createCategory(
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

    if (await this.isDuplicateName(category.userId, category.name)) {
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
  async updateCategory(
    id: string,
    userId: string,
    input: UpdateCategoryInput,
  ): Promise<Result.Result<Category, string>> {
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
      (await this.isDuplicateName(userId, updatedCategory.name, id))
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
  async deleteCategory(
    id: string,
    userId: string,
  ): Promise<Result.Result<Category, string>> {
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

  private async isDuplicateName(
    userId: string,
    name: string,
    excludeId?: string,
  ): Promise<boolean> {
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
