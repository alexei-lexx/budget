import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { CategoryService } from "../../ports/services/category-service";
import { fakeCategory } from "../../test-utils/models/category-fakes";
import { createMockCategoryService } from "../../test-utils/services/category-service-mocks";
import { generateId } from "../../types/id";
import { createGetCategoriesTool } from "./get-categories";

describe("createGetCategoriesTool", () => {
  let mockCategoryService: Mocked<CategoryService>;
  const userId = generateId();
  const today = "2000-01-02";
  const context = { userId, today };

  beforeEach(() => {
    mockCategoryService = createMockCategoryService();
  });

  // Happy path

  it("returns tool with correct name", () => {
    // Act
    const categoriesTool = createGetCategoriesTool({
      categoryService: mockCategoryService,
    });

    // Assert
    expect(categoriesTool.name).toBe("get_categories");
  });

  it("calls category service with user id, scope, and today", async () => {
    // Arrange
    // Service returns no categories
    mockCategoryService.findManyWithKeywords.mockResolvedValue(
      Result.succeed([]),
    );

    const categoriesTool = createGetCategoriesTool({
      categoryService: mockCategoryService,
    });

    // Act
    await categoriesTool.invoke({ scope: "ALL" }, { context });

    // Assert
    expect(mockCategoryService.findManyWithKeywords).toHaveBeenCalledWith({
      userId,
      scope: "ALL",
      today,
    });
  });

  it("returns required fields with keywords", async () => {
    // Arrange
    const groceries = fakeCategory({
      userId,
      name: "Groceries",
      type: "EXPENSE",
      isArchived: false,
    });
    const salary = fakeCategory({
      userId,
      name: "Salary",
      type: "INCOME",
      isArchived: true,
    });
    // Service returns two fully populated categories with keywords.
    mockCategoryService.findManyWithKeywords.mockResolvedValue(
      Result.succeed([
        { category: groceries, keywords: ["whole foods", "costco"] },
        { category: salary, keywords: [] },
      ]),
    );

    const categoriesTool = createGetCategoriesTool({
      categoryService: mockCategoryService,
    });

    // Act
    const result = await categoriesTool.invoke({ scope: "ALL" }, { context });

    // Assert
    expect(result).toEqual({
      data: [
        {
          excludeFromReports: groceries.excludeFromReports,
          id: groceries.id,
          name: "Groceries",
          type: "EXPENSE",
          isArchived: false,
          keywords: ["whole foods", "costco"],
        },
        {
          excludeFromReports: salary.excludeFromReports,
          id: salary.id,
          name: "Salary",
          type: "INCOME",
          isArchived: true,
          keywords: [],
        },
      ],
      success: true,
    });
  });

  it("returns empty array when user has no categories", async () => {
    // Arrange
    // Service returns no categories
    mockCategoryService.findManyWithKeywords.mockResolvedValue(
      Result.succeed([]),
    );

    const categoriesTool = createGetCategoriesTool({
      categoryService: mockCategoryService,
    });

    // Act
    const result = await categoriesTool.invoke({ scope: "ALL" }, { context });

    // Assert
    expect(result).toEqual({ data: [], success: true });
  });

  // Validation failures

  it("throws when userId in context is not valid UUID", async () => {
    // Arrange
    const categoriesTool = createGetCategoriesTool({
      categoryService: mockCategoryService,
    });

    // Act & Assert
    await expect(
      categoriesTool.invoke(
        { scope: "ALL" },
        { context: { ...context, userId: "not-a-uuid" } },
      ),
    ).rejects.toThrow();
  });

  it("fails when today in context is not valid date", async () => {
    // Arrange
    const categoriesTool = createGetCategoriesTool({
      categoryService: mockCategoryService,
    });

    // Act & Assert
    await expect(
      categoriesTool.invoke(
        { scope: "ALL" },
        { context: { ...context, today: "not-a-date" } },
      ),
    ).rejects.toThrow();
  });

  // Dependency failures

  it("fails when category service fails", async () => {
    // Arrange
    // Service returns failure.
    mockCategoryService.findManyWithKeywords.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    const categoriesTool = createGetCategoriesTool({
      categoryService: mockCategoryService,
    });

    // Act
    const result = await categoriesTool.invoke({ scope: "ALL" }, { context });

    // Assert
    expect(result).toEqual({ error: "Something went wrong", success: false });
  });
});
