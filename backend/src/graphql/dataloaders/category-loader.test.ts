import DataLoader from "dataloader";
import { Result } from "effect";
import { GraphQLError } from "graphql";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { Logger } from "../../ports/providers/logger";
import { CategoryService } from "../../ports/services/category-service";
import { fakeCategory } from "../../test-utils/models/category-fakes";
import { createMockLogger } from "../../test-utils/providers/logger-mocks";
import { createMockCategoryService } from "../../test-utils/services/category-service-mocks";
import { toId } from "../../types/id";
import { batchLoadCategories, createCategoryLoader } from "./category-loader";

describe("Category Batch Loader", () => {
  let deps: {
    categoryService: Mocked<CategoryService>;
    logger: Mocked<Logger>;
  };

  beforeEach(() => {
    deps = {
      categoryService: createMockCategoryService(),
      logger: createMockLogger(),
    };
  });

  describe("batchLoadCategories", () => {
    it("batch-loads 5 valid category IDs and returns correct data", async () => {
      // Create 5 fake categories
      const category1 = fakeCategory({
        id: toId("cat-1"),
        name: "Groceries",
        isArchived: false,
      });
      const category2 = fakeCategory({
        id: toId("cat-2"),
        name: "Transportation",
        isArchived: true,
      });
      const category3 = fakeCategory({
        id: toId("cat-3"),
        name: "Entertainment",
        isArchived: false,
      });
      const category4 = fakeCategory({
        id: toId("cat-4"),
        name: "Utilities",
        isArchived: true,
      });
      const category5 = fakeCategory({
        id: toId("cat-5"),
        name: "Healthcare",
        isArchived: false,
      });

      // Mock service to return categories
      deps.categoryService.findManyWithArchivedByIds.mockResolvedValue(
        Result.succeed([category3, category4, category1, category2, category5]),
      );

      const result = await batchLoadCategories(
        {
          categoryIds: [
            toId("cat-1"),
            toId("cat-2"),
            toId("cat-3"),
            toId("cat-4"),
            toId("cat-5"),
          ],
          userId: toId("test-user-id"),
        },
        deps,
      );

      expect(result).toHaveLength(5);

      expect(result[0]).toEqual({
        id: "cat-1",
        name: "Groceries",
        isArchived: false,
      });

      expect(result[1]).toEqual({
        id: "cat-2",
        name: "Transportation",
        isArchived: true,
      });

      expect(result[2]).toEqual({
        id: "cat-3",
        name: "Entertainment",
        isArchived: false,
      });

      expect(result[3]).toEqual({
        id: "cat-4",
        name: "Utilities",
        isArchived: true,
      });

      expect(result[4]).toEqual({
        id: "cat-5",
        name: "Healthcare",
        isArchived: false,
      });
    });

    it("handles mix of valid and non-existent categories with stub data", async () => {
      const validCategory = fakeCategory({ id: toId("cat-valid") });

      deps.categoryService.findManyWithArchivedByIds.mockResolvedValue(
        Result.succeed([validCategory]),
      );

      const result = await batchLoadCategories(
        {
          categoryIds: [toId("cat-valid"), toId("cat-missing")],
          userId: toId("test-user-id"),
        },
        deps,
      );

      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({
        id: "cat-valid",
        name: validCategory.name,
        isArchived: validCategory.isArchived,
      });
      // Missing category should return stub data
      expect(result[1]).toEqual({
        id: "cat-missing",
        name: "Unknown",
        isArchived: false,
      });
    });

    it("handles duplicate IDs by deduplicating and preserving order", async () => {
      const category = fakeCategory({ id: toId("cat-1") });

      deps.categoryService.findManyWithArchivedByIds.mockResolvedValue(
        Result.succeed([category]),
      );

      const result = await batchLoadCategories(
        {
          categoryIds: [toId("cat-1"), toId("cat-1"), toId("cat-1")],
          userId: toId("test-user-id"),
        },
        deps,
      );

      // Should still return 3 items (same count as input), all with same category data
      expect(result).toHaveLength(3);
      result.forEach((cat) => {
        expect(cat).toEqual({
          id: "cat-1",
          name: category.name,
          isArchived: category.isArchived,
        });
      });
    });

    it("returns empty array for empty input", async () => {
      const result = await batchLoadCategories(
        { categoryIds: [], userId: toId("test-user-id") },
        deps,
      );

      expect(result).toEqual([]);
      expect(
        deps.categoryService.findManyWithArchivedByIds,
      ).not.toHaveBeenCalled();
    });

    it("fails with GraphQLError when service fails", async () => {
      // Arrange

      // Service returns failure
      deps.categoryService.findManyWithArchivedByIds.mockResolvedValue(
        Result.fail("Service failure"),
      );

      // Act
      const promise = batchLoadCategories(
        { categoryIds: [toId("cat-1")], userId: toId("test-user-id") },
        deps,
      );

      // Assert
      await expect(promise).rejects.toThrow(GraphQLError);
      await expect(promise).rejects.toThrow("Service failure");
    });
  });

  describe("createCategoryLoader", () => {
    it("creates DataLoader instance", () => {
      const loader = createCategoryLoader({
        ...deps,
        getUserId: async () => toId("test-user-id"),
      });

      expect(loader).toBeInstanceOf(DataLoader);
    });

    it("batch-loads through DataLoader with valid ID", async () => {
      const category = fakeCategory({ id: toId("cat-1") });

      deps.categoryService.findManyWithArchivedByIds.mockResolvedValue(
        Result.succeed([category]),
      );

      const loader = createCategoryLoader({
        ...deps,
        getUserId: async () => toId("test-user-id"),
      });

      const result = await loader.load(toId("cat-1"));

      expect(result).toEqual({
        id: "cat-1",
        name: category.name,
        isArchived: category.isArchived,
      });
    });
  });
});
