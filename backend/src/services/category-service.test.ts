import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { NAME_MAX_LENGTH, NAME_MIN_LENGTH } from "../models/category";
import { CategoryRepository } from "../ports/repositories/category-repository";
import { TransactionRepository } from "../ports/repositories/transaction-repository";
import {
  fakeCategory,
  fakeCreateCategoryInput,
} from "../test-utils/models/category-fakes";
import { fakeTransaction } from "../test-utils/models/transaction-fakes";
import { createMockCategoryRepository } from "../test-utils/repositories/category-repository-mocks";
import { createMockTransactionRepository } from "../test-utils/repositories/transaction-repository-mocks";
import { toDateString } from "../types/date-string";
import { Id, generateId } from "../types/id";
import { CategoryServiceImpl } from "./category-service";

describe("CategoryService", () => {
  let mockCategoryRepository: Mocked<CategoryRepository>;
  let mockTransactionRepository: Mocked<TransactionRepository>;
  let service: CategoryServiceImpl;
  let userId: Id;

  beforeEach(() => {
    mockCategoryRepository = createMockCategoryRepository();
    mockTransactionRepository = createMockTransactionRepository();
    service = new CategoryServiceImpl(
      mockCategoryRepository,
      mockTransactionRepository,
    );
    userId = generateId();

    // Default: no existing categories for duplicate-name lookup
    mockCategoryRepository.findManyByUserId.mockResolvedValue([]);
    // Default: no active transactions in category
    mockTransactionRepository.hasTransactionsForCategory.mockResolvedValue(
      false,
    );
  });

  describe("findManyWithKeywords", () => {
    const today = toDateString("2000-04-01");

    // Happy path

    it("returns categories with empty keywords when no transactions exist", async () => {
      // Arrange
      const category = fakeCategory();
      // Repository returns one active category.
      mockCategoryRepository.findManyByUserId.mockResolvedValue([category]);
      // No transactions in lookback window.
      mockTransactionRepository.findManyByUserId.mockResolvedValue([]);

      // Act
      const result = await service.findManyWithKeywords({
        userId,
        scope: "ACTIVE",
        today,
      });

      // Assert
      expect(result).toEqual(Result.succeed([{ category, keywords: [] }]));
      expect(mockCategoryRepository.findManyByUserId).toHaveBeenCalledWith(
        userId,
        { type: undefined },
      );
    });

    it("excludes transactions without categoryId", async () => {
      // Arrange
      const category = fakeCategory();
      // Repository returns one active category.
      mockCategoryRepository.findManyByUserId.mockResolvedValue([category]);
      // Transactions lack categoryId so cannot contribute keywords.
      mockTransactionRepository.findManyByUserId.mockResolvedValue([
        fakeTransaction({
          categoryId: undefined,
          description: "should be ignored",
        }),
        fakeTransaction({ categoryId: undefined, description: "also ignored" }),
      ]);

      // Act
      const result = await service.findManyWithKeywords({
        userId,
        scope: "ACTIVE",
        today,
      });

      // Assert
      expect(result).toEqual(Result.succeed([{ category, keywords: [] }]));
    });

    it("excludes transactions without description", async () => {
      // Arrange
      const category = fakeCategory();
      // Repository returns one active category.
      mockCategoryRepository.findManyByUserId.mockResolvedValue([category]);
      // Transactions lack description so cannot contribute keywords.
      mockTransactionRepository.findManyByUserId.mockResolvedValue([
        fakeTransaction({ categoryId: category.id, description: undefined }),
        fakeTransaction({ categoryId: category.id, description: undefined }),
      ]);

      // Act
      const result = await service.findManyWithKeywords({
        userId,
        scope: "ACTIVE",
        today,
      });

      // Assert
      expect(result).toEqual(Result.succeed([{ category, keywords: [] }]));
    });

    it("excludes transactions with unknown categoryId", async () => {
      // Arrange
      const activeCategory = fakeCategory({ isArchived: false });
      const archivedCategory = fakeCategory({ isArchived: true });
      // Repository returns only active category.
      mockCategoryRepository.findManyByUserId.mockResolvedValue([
        activeCategory,
      ]);
      // Transaction of archived category must not add keywords.
      mockTransactionRepository.findManyByUserId.mockResolvedValue([
        fakeTransaction({
          categoryId: activeCategory.id,
          description: "milk and eggs",
        }),
        fakeTransaction({
          categoryId: archivedCategory.id,
          description: "should be filtered out",
        }),
      ]);

      // Act
      const result = await service.findManyWithKeywords({
        userId,
        scope: "ACTIVE",
        today,
      });

      // Assert
      expect(result).toEqual(
        Result.succeed([
          { category: activeCategory, keywords: ["milk and eggs"] },
        ]),
      );
    });

    it("groups keywords by categoryId", async () => {
      // Arrange
      const groceryCategory = fakeCategory();
      const eatingOutCategory = fakeCategory();
      // Repository returns two active categories.
      mockCategoryRepository.findManyByUserId.mockResolvedValue([
        groceryCategory,
        eatingOutCategory,
      ]);
      // Transactions interleave between both categories.
      mockTransactionRepository.findManyByUserId.mockResolvedValue([
        fakeTransaction({
          categoryId: groceryCategory.id,
          description: "whole foods",
        }),
        fakeTransaction({
          categoryId: eatingOutCategory.id,
          description: "pizza place",
        }),
        fakeTransaction({
          categoryId: groceryCategory.id,
          description: "costco",
        }),
        fakeTransaction({
          categoryId: eatingOutCategory.id,
          description: "sushi restaurant",
        }),
      ]);

      // Act
      const result = await service.findManyWithKeywords({
        userId,
        scope: "ACTIVE",
        today,
      });

      // Assert
      expect(result).toEqual(
        Result.succeed([
          { category: groceryCategory, keywords: ["whole foods", "costco"] },
          {
            category: eatingOutCategory,
            keywords: ["pizza place", "sushi restaurant"],
          },
        ]),
      );
    });

    it("deduplicates repeated keywords", async () => {
      // Arrange
      const category = fakeCategory();
      // Repository returns one active category.
      mockCategoryRepository.findManyByUserId.mockResolvedValue([category]);
      // Transactions repeat same descriptions.
      mockTransactionRepository.findManyByUserId.mockResolvedValue([
        fakeTransaction({ categoryId: category.id, description: "ice cream" }),
        fakeTransaction({ categoryId: category.id, description: "ice cream" }),
        fakeTransaction({ categoryId: category.id, description: "milk" }),
        fakeTransaction({ categoryId: category.id, description: "milk" }),
      ]);

      // Act
      const result = await service.findManyWithKeywords({
        userId,
        scope: "ACTIVE",
        today,
      });

      // Assert
      expect(result).toEqual(
        Result.succeed([{ category, keywords: ["ice cream", "milk"] }]),
      );
    });

    it("returns empty array without reading transactions when no categories exist", async () => {
      // Arrange
      // Repository returns no categories.
      mockCategoryRepository.findManyByUserId.mockResolvedValue([]);

      // Act
      const result = await service.findManyWithKeywords({
        userId,
        scope: "ACTIVE",
        today,
      });

      // Assert
      expect(result).toEqual(Result.succeed([]));
      expect(mockTransactionRepository.findManyByUserId).not.toHaveBeenCalled();
    });

    it("reads transactions from last 90 days by default", async () => {
      // Arrange
      // Repository returns one active category.
      mockCategoryRepository.findManyByUserId.mockResolvedValue([
        fakeCategory(),
      ]);
      // No transactions in lookback window.
      mockTransactionRepository.findManyByUserId.mockResolvedValue([]);

      // Act
      await service.findManyWithKeywords({ userId, scope: "ACTIVE", today });

      // Assert
      expect(mockTransactionRepository.findManyByUserId).toHaveBeenCalledWith(
        userId,
        { dateAfter: "2000-01-02", dateBefore: today },
      );
    });

    it("keeps first 10 keywords per category by default", async () => {
      // Arrange
      const category = fakeCategory();
      // Repository returns one active category.
      mockCategoryRepository.findManyByUserId.mockResolvedValue([category]);
      // Transactions exceed default keyword limit.
      mockTransactionRepository.findManyByUserId.mockResolvedValue(
        Array.from({ length: 15 }, (_element, index) =>
          fakeTransaction({
            categoryId: category.id,
            description: `description ${index}`,
          }),
        ),
      );

      // Act
      const result = await service.findManyWithKeywords({
        userId,
        scope: "ACTIVE",
        today,
      });

      // Assert
      expect(result).toEqual(
        Result.succeed([
          {
            category,
            keywords: Array.from(
              { length: 10 },
              (_element, index) => `description ${index}`,
            ),
          },
        ]),
      );
    });

    it("reads transactions from given lookback window", async () => {
      // Arrange
      // Repository returns one active category.
      mockCategoryRepository.findManyByUserId.mockResolvedValue([
        fakeCategory(),
      ]);
      // No transactions in lookback window.
      mockTransactionRepository.findManyByUserId.mockResolvedValue([]);

      // Act
      await service.findManyWithKeywords({
        userId,
        scope: "ACTIVE",
        today,
        lookbackDays: 3,
      });

      // Assert
      expect(mockTransactionRepository.findManyByUserId).toHaveBeenCalledWith(
        userId,
        { dateAfter: "2000-03-29", dateBefore: today },
      );
    });

    it("keeps given number of keywords per category", async () => {
      // Arrange
      const category = fakeCategory();
      // Repository returns one active category.
      mockCategoryRepository.findManyByUserId.mockResolvedValue([category]);
      // Transactions exceed given keyword limit.
      mockTransactionRepository.findManyByUserId.mockResolvedValue([
        fakeTransaction({ categoryId: category.id, description: "first" }),
        fakeTransaction({ categoryId: category.id, description: "second" }),
        fakeTransaction({ categoryId: category.id, description: "third" }),
      ]);

      // Act
      const result = await service.findManyWithKeywords({
        userId,
        scope: "ACTIVE",
        today,
        maxKeywordsPerCategory: 2,
      });

      // Assert
      expect(result).toEqual(
        Result.succeed([{ category, keywords: ["first", "second"] }]),
      );
    });

    // Dependency failures

    it("fails when category repository throws", async () => {
      // Arrange
      // Category repository throws on database error.
      mockCategoryRepository.findManyByUserId.mockRejectedValue(
        new Error("Something went wrong"),
      );

      // Act & Assert
      await expect(
        service.findManyWithKeywords({ userId, scope: "ACTIVE", today }),
      ).rejects.toThrow("Something went wrong");
      expect(mockTransactionRepository.findManyByUserId).not.toHaveBeenCalled();
    });
  });

  describe("findMany", () => {
    // Happy path

    it("returns active categories when no type provided", async () => {
      // Arrange
      // Repository returns two categories
      const categories = [fakeCategory(), fakeCategory()];
      mockCategoryRepository.findManyByUserId.mockResolvedValue(categories);

      // Act
      const result = await service.findMany(userId, {
        scope: "ACTIVE",
      });

      // Assert
      expect(result).toEqual(Result.succeed(categories));
      expect(mockCategoryRepository.findManyByUserId).toHaveBeenCalledWith(
        userId,
        { type: undefined },
      );
    });

    it("returns active categories filtered by given type", async () => {
      // Arrange
      const type = "INCOME";
      // Repository returns two income categories
      const categories = [fakeCategory(), fakeCategory()];
      mockCategoryRepository.findManyByUserId.mockResolvedValue(categories);

      // Act
      const result = await service.findMany(userId, {
        scope: "ACTIVE",
        type,
      });

      // Assert
      expect(result).toEqual(Result.succeed(categories));
      expect(mockCategoryRepository.findManyByUserId).toHaveBeenCalledWith(
        userId,
        { type },
      );
    });

    it("returns both active and archived categories when scope is all", async () => {
      // Arrange
      const categories = [
        fakeCategory({ isArchived: true }),
        fakeCategory({ isArchived: false }),
      ];
      mockCategoryRepository.findManyWithArchivedByUserId.mockResolvedValue(
        categories,
      );

      // Act
      const result = await service.findMany(userId, {
        scope: "ALL",
      });

      // Assert
      expect(result).toEqual(Result.succeed(categories));
      expect(
        mockCategoryRepository.findManyWithArchivedByUserId,
      ).toHaveBeenCalledWith(userId);
    });

    it("returns only archived categories when scope is archived", async () => {
      // Arrange
      const categories = [
        fakeCategory({ isArchived: true }),
        fakeCategory({ isArchived: false }),
      ];
      mockCategoryRepository.findManyWithArchivedByUserId.mockResolvedValue(
        categories,
      );

      // Act
      const result = await service.findMany(userId, {
        scope: "ARCHIVED",
      });

      // Assert
      expect(result).toEqual(
        Result.succeed(categories.filter((category) => category.isArchived)),
      );
      expect(
        mockCategoryRepository.findManyWithArchivedByUserId,
      ).toHaveBeenCalledWith(userId);
    });

    it("filters by type when scope is all", async () => {
      // Arrange
      const matchingType = "INCOME";
      const categories = [
        fakeCategory({ type: matchingType, isArchived: true }),
        fakeCategory({ type: "EXPENSE", isArchived: false }),
      ];
      mockCategoryRepository.findManyWithArchivedByUserId.mockResolvedValue(
        categories,
      );

      // Act
      const result = await service.findMany(userId, {
        scope: "ALL",
        type: matchingType,
      });

      // Assert
      expect(result).toEqual(Result.succeed(categories.slice(0, 1))); // Only the first category
    });
  });

  describe("findManyWithArchivedByIds", () => {
    // Happy path

    it("returns active and archived categories for user and IDs", async () => {
      // Arrange
      const categories = [
        fakeCategory({ isArchived: false }),
        fakeCategory({ isArchived: true }),
      ];
      const ids = categories.map((category) => category.id);

      // Repository returns active and archived categories
      mockCategoryRepository.findManyWithArchivedByIds.mockResolvedValue(
        categories,
      );

      // Act
      const result = await service.findManyWithArchivedByIds({ userId, ids });

      // Assert
      expect(result).toEqual(Result.succeed(categories));
      expect(
        mockCategoryRepository.findManyWithArchivedByIds,
      ).toHaveBeenCalledWith({ userId, ids });
    });

    it("returns empty list for empty IDs", async () => {
      // Arrange

      // Repository returns no categories
      mockCategoryRepository.findManyWithArchivedByIds.mockResolvedValue([]);

      // Act
      const result = await service.findManyWithArchivedByIds({
        userId,
        ids: [],
      });

      // Assert
      expect(result).toEqual(Result.succeed([]));
      expect(
        mockCategoryRepository.findManyWithArchivedByIds,
      ).toHaveBeenCalledWith({ userId, ids: [] });
    });

    // Dependency failures

    it("propagates repository errors", async () => {
      // Arrange

      // Repository throws on DB error
      mockCategoryRepository.findManyWithArchivedByIds.mockRejectedValue(
        new Error("Something went wrong"),
      );

      // Act & Assert
      await expect(
        service.findManyWithArchivedByIds({ userId, ids: [generateId()] }),
      ).rejects.toThrow("Something went wrong");
    });
  });

  describe("create", () => {
    // Happy path

    it("creates and returns new category", async () => {
      // Arrange
      const input = fakeCreateCategoryInput({ userId });

      // Act
      const result = await service.create(input);

      // Assert
      expect(result).toEqual(
        Result.succeed(
          expect.objectContaining({
            userId,
            name: input.name,
            type: input.type,
            excludeFromReports: input.excludeFromReports,
            isArchived: false,
          }),
        ),
      );
      expect(mockCategoryRepository.create).toHaveBeenCalledTimes(1);
      expect(mockCategoryRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          userId,
          name: input.name,
          type: input.type,
          excludeFromReports: input.excludeFromReports,
          isArchived: false,
        }),
      );
    });

    it("trims name before persisting", async () => {
      // Arrange
      const input = fakeCreateCategoryInput({ name: "  Groceries  " });

      // Act
      await service.create(input);

      // Assert
      expect(mockCategoryRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Groceries" }),
      );
    });

    // Validation failures

    it("fails when model invariant is violated", async () => {
      // Arrange
      // Empty name triggers ModelError, which the service must expose as failure
      const input = fakeCreateCategoryInput({ name: "" });

      // Act
      const result = await service.create(input);

      // Assert
      expect(result).toEqual(
        Result.fail(
          `Category name must be between ${NAME_MIN_LENGTH} and ${NAME_MAX_LENGTH} characters`,
        ),
      );
      expect(mockCategoryRepository.create).not.toHaveBeenCalled();
    });

    it("fails when name matches existing category case-insensitively", async () => {
      // Arrange
      // Existing category uses same name in different casing
      mockCategoryRepository.findManyByUserId.mockResolvedValue([
        fakeCategory({ userId, name: "GROCERIES" }),
      ]);
      const input = fakeCreateCategoryInput({ userId, name: "groceries" });

      // Act
      const result = await service.create(input);

      // Assert
      expect(result).toEqual(
        Result.fail('Category "groceries" already exists'),
      );
      expect(mockCategoryRepository.create).not.toHaveBeenCalled();
    });
  });

  describe("update", () => {
    // Happy path

    it("returns updated category", async () => {
      // Arrange
      const categoryId = generateId();
      const existingCategory = fakeCategory({
        id: categoryId,
        userId,
        name: "Original",
        type: "EXPENSE",
      });

      mockCategoryRepository.findOneById.mockResolvedValue(existingCategory);
      mockCategoryRepository.update.mockImplementation(async (category) =>
        category.bumpVersion(),
      );

      // Act
      const result = await service.update({
        id: categoryId,
        userId,
        input: {
          name: "New Name",
          type: "INCOME",
        },
      });

      // Assert
      expect(result).toEqual(
        Result.succeed(
          expect.objectContaining({
            id: categoryId,
            userId,
            name: "New Name",
            type: "INCOME",
          }),
        ),
      );
      expect(mockCategoryRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({
          id: categoryId,
          name: "New Name",
          type: "INCOME",
        }),
      );
    });

    it("trims name before persisting", async () => {
      // Arrange
      const categoryId = generateId();
      const existingCategory = fakeCategory({ id: categoryId, userId });

      mockCategoryRepository.findOneById.mockResolvedValue(existingCategory);
      mockCategoryRepository.update.mockImplementation(async (category) =>
        category.bumpVersion(),
      );

      // Act
      await service.update({
        id: categoryId,
        userId,
        input: {
          name: "  Groceries  ",
        },
      });

      // Assert
      expect(mockCategoryRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({ name: "Groceries" }),
      );
    });

    it("allows keeping same name", async () => {
      // Arrange
      const categoryId = generateId();
      const currentCategory = fakeCategory({
        id: categoryId,
        userId,
        name: "Groceries",
      });

      mockCategoryRepository.findOneById.mockResolvedValue(currentCategory);
      mockCategoryRepository.update.mockImplementation(async (category) =>
        category.bumpVersion(),
      );

      // Act
      const result = await service.update({
        id: categoryId,
        userId,
        input: {
          name: "Groceries",
        },
      });

      // Assert
      expect(result).toEqual(
        Result.succeed(expect.objectContaining({ name: "Groceries" })),
      );
      expect(mockCategoryRepository.update).toHaveBeenCalled();
      // No duplicate-name lookup when the name does not change
      expect(mockCategoryRepository.findManyByUserId).not.toHaveBeenCalled();
    });

    it("changes type when category has no active transactions", async () => {
      // Arrange
      const categoryId = generateId();
      const existingCategory = fakeCategory({
        id: categoryId,
        userId,
        type: "EXPENSE",
      });

      // Category exists
      mockCategoryRepository.findOneById.mockResolvedValue(existingCategory);
      // Category has no active transactions
      mockTransactionRepository.hasTransactionsForCategory.mockResolvedValue(
        false,
      );
      // Persists and returns updated category
      mockCategoryRepository.update.mockImplementation(async (category) =>
        category.bumpVersion(),
      );

      // Act
      const result = await service.update({
        id: categoryId,
        userId,
        input: {
          type: "INCOME",
        },
      });

      // Assert
      expect(result).toEqual(
        Result.succeed(expect.objectContaining({ type: "INCOME" })),
      );
      expect(
        mockTransactionRepository.hasTransactionsForCategory,
      ).toHaveBeenCalledWith({ categoryId, userId });
      expect(mockCategoryRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({ id: categoryId, type: "INCOME" }),
      );
    });

    it("updates category with active transactions when type does not change", async () => {
      // Arrange
      const categoryId = generateId();
      const existingCategory = fakeCategory({
        id: categoryId,
        userId,
        type: "EXPENSE",
        excludeFromReports: false,
      });

      // Category exists
      mockCategoryRepository.findOneById.mockResolvedValue(existingCategory);
      // Category has active transactions
      mockTransactionRepository.hasTransactionsForCategory.mockResolvedValue(
        true,
      );
      // Persists and returns updated category
      mockCategoryRepository.update.mockImplementation(async (category) =>
        category.bumpVersion(),
      );

      // Act
      const result = await service.update({
        id: categoryId,
        userId,
        input: {
          name: "New Name",
          type: "EXPENSE",
          excludeFromReports: true,
        },
      });

      // Assert
      expect(result).toEqual(
        Result.succeed(
          expect.objectContaining({
            name: "New Name",
            type: "EXPENSE",
            excludeFromReports: true,
          }),
        ),
      );
      expect(
        mockTransactionRepository.hasTransactionsForCategory,
      ).not.toHaveBeenCalled();
      expect(mockCategoryRepository.update).toHaveBeenCalled();
    });

    // Validation failures

    it("fails when category is not found", async () => {
      // Arrange
      const categoryId = generateId();

      mockCategoryRepository.findOneById.mockResolvedValue(null);

      // Act
      const result = await service.update({
        id: categoryId,
        userId,
        input: {
          name: "New Name",
        },
      });

      // Assert
      expect(result).toEqual(Result.fail("Category not found"));
      expect(mockCategoryRepository.update).not.toHaveBeenCalled();
    });

    it("fails when model invariant is violated", async () => {
      // Arrange
      const categoryId = generateId();
      const currentCategory = fakeCategory({ id: categoryId, userId });
      mockCategoryRepository.findOneById.mockResolvedValue(currentCategory);
      // Empty name triggers ModelError, which the service must expose as failure
      const input = { name: "" };

      // Act
      const result = await service.update({ id: categoryId, userId, input });

      // Assert
      expect(result).toEqual(
        Result.fail(
          `Category name must be between ${NAME_MIN_LENGTH} and ${NAME_MAX_LENGTH} characters`,
        ),
      );
      expect(mockCategoryRepository.update).not.toHaveBeenCalled();
    });

    it("fails when updating archived category", async () => {
      // Arrange
      const categoryId = generateId();
      // Archived category
      const currentCategory = fakeCategory({
        id: categoryId,
        userId,
        isArchived: true,
      });
      mockCategoryRepository.findOneById.mockResolvedValue(currentCategory);

      // Act
      const result = await service.update({
        id: categoryId,
        userId,
        input: {
          name: "New Name",
        },
      });

      // Assert
      expect(result).toEqual(Result.fail("Cannot update archived category"));
      expect(mockCategoryRepository.update).not.toHaveBeenCalled();
    });

    it("fails when updated name already exists for another category", async () => {
      // Arrange
      const categoryId = generateId();
      const currentCategory = fakeCategory({
        id: categoryId,
        userId,
        name: "Utilities",
      });
      const otherCategory = fakeCategory({ userId, name: "Groceries" });

      mockCategoryRepository.findOneById.mockResolvedValue(currentCategory);
      // Another category already has the name "Groceries"
      mockCategoryRepository.findManyByUserId.mockResolvedValue([
        currentCategory,
        otherCategory,
      ]);

      // Act
      const result = await service.update({
        id: categoryId,
        userId,
        input: {
          name: "Groceries",
        },
      });

      // Assert
      expect(result).toEqual(
        Result.fail('Category "Groceries" already exists'),
      );
      expect(mockCategoryRepository.update).not.toHaveBeenCalled();
    });

    it("fails when type changes and category has active transactions", async () => {
      // Arrange
      const categoryId = generateId();
      const existingCategory = fakeCategory({
        id: categoryId,
        userId,
        type: "EXPENSE",
      });

      // Category exists
      mockCategoryRepository.findOneById.mockResolvedValue(existingCategory);
      // Category has active transactions
      mockTransactionRepository.hasTransactionsForCategory.mockResolvedValue(
        true,
      );

      // Act
      const result = await service.update({
        id: categoryId,
        userId,
        input: {
          type: "INCOME",
        },
      });

      // Assert
      expect(result).toEqual(
        Result.fail("Cannot change type of category with transactions"),
      );
      expect(
        mockTransactionRepository.hasTransactionsForCategory,
      ).toHaveBeenCalledWith({ categoryId, userId });
      expect(mockCategoryRepository.update).not.toHaveBeenCalled();
    });
  });

  describe("delete", () => {
    // Happy path

    it("returns archived category", async () => {
      // Arrange
      const categoryId = generateId();
      const currentCategory = fakeCategory({
        id: categoryId,
        userId,
        isArchived: false,
      });

      mockCategoryRepository.findOneById.mockResolvedValue(currentCategory);
      mockCategoryRepository.update.mockImplementation(async (category) =>
        category.bumpVersion(),
      );

      // Act
      const result = await service.delete({ id: categoryId, userId });

      // Assert
      expect(result).toEqual(
        Result.succeed(expect.objectContaining({ isArchived: true })),
      );
      expect(mockCategoryRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({ id: categoryId, isArchived: true }),
      );
    });

    // Validation failures

    it("fails when category is not found", async () => {
      // Arrange
      const categoryId = generateId();

      mockCategoryRepository.findOneById.mockResolvedValue(null);

      // Act
      const result = await service.delete({ id: categoryId, userId });

      // Assert
      expect(result).toEqual(Result.fail("Category not found"));
      expect(mockCategoryRepository.update).not.toHaveBeenCalled();
    });

    it("fails when category already archived", async () => {
      // Arrange
      const categoryId = generateId();
      // Archived category
      const currentCategory = fakeCategory({
        id: categoryId,
        userId,
        isArchived: true,
      });

      mockCategoryRepository.findOneById.mockResolvedValue(currentCategory);

      // Act
      const result = await service.delete({ id: categoryId, userId });

      // Assert
      expect(result).toEqual(Result.fail("Cannot archive archived category"));
      expect(mockCategoryRepository.update).not.toHaveBeenCalled();
    });
  });
});
