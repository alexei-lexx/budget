import { faker } from "@faker-js/faker";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { toCategoryDto } from "../../agent-dtos/category-dto";
import { CategoryService } from "../../ports/services/category-service";
import { fakeCategory } from "../../test-utils/models/category-fakes";
import { createMockCategoryService } from "../../test-utils/services/category-service-mocks";
import { generateId } from "../../types/id";
import { createUpdateCategoryTool } from "./update-category";

describe("createUpdateCategoryTool", () => {
  let mockCategoryService: Mocked<CategoryService>;
  const userId = generateId();

  beforeEach(() => {
    mockCategoryService = createMockCategoryService();
  });

  it("returns tool with correct name", () => {
    // Act
    const updateTool = createUpdateCategoryTool({
      categoryService: mockCategoryService,
    });

    // Assert
    expect(updateTool.name).toBe("update_category");
  });

  // Happy path

  it("updates category excludeFromReports", async () => {
    // Arrange
    const categoryId = generateId();
    const updated = fakeCategory();

    // Updates and returns category
    mockCategoryService.update.mockResolvedValue(Result.succeed(updated));

    const updateTool = createUpdateCategoryTool({
      categoryService: mockCategoryService,
    });

    const input = {
      id: categoryId,
      excludeFromReports: faker.datatype.boolean(),
    };

    // Act
    const result = await updateTool.invoke(input, { context: { userId } });

    // Assert
    expect(result).toEqual({ data: toCategoryDto(updated), success: true });

    expect(mockCategoryService.update).toHaveBeenCalledWith({
      id: categoryId,
      userId,
      input: { excludeFromReports: input.excludeFromReports },
    });
  });

  it("updates category name", async () => {
    // Arrange
    const categoryId = generateId();
    const updated = fakeCategory();

    // Updates and returns category
    mockCategoryService.update.mockResolvedValue(Result.succeed(updated));

    const updateTool = createUpdateCategoryTool({
      categoryService: mockCategoryService,
    });

    const input = {
      id: categoryId,
      name: "Renamed",
    };

    // Act
    const result = await updateTool.invoke(input, { context: { userId } });

    // Assert
    expect(result).toEqual({ data: toCategoryDto(updated), success: true });

    expect(mockCategoryService.update).toHaveBeenCalledWith({
      id: categoryId,
      userId,
      input: { name: "Renamed" },
    });
  });

  it("updates category type", async () => {
    // Arrange
    const categoryId = generateId();
    const updated = fakeCategory();

    // Updates and returns category
    mockCategoryService.update.mockResolvedValue(Result.succeed(updated));

    const updateTool = createUpdateCategoryTool({
      categoryService: mockCategoryService,
    });

    const input = {
      id: categoryId,
      type: "INCOME",
    } as const;

    // Act
    const result = await updateTool.invoke(input, { context: { userId } });

    // Assert
    expect(result).toEqual({ data: toCategoryDto(updated), success: true });

    expect(mockCategoryService.update).toHaveBeenCalledWith({
      id: categoryId,
      userId,
      input: { type: "INCOME" },
    });
  });

  it("updates all fields at once", async () => {
    // Arrange
    const categoryId = generateId();
    const updated = fakeCategory();

    // Updates and returns category
    mockCategoryService.update.mockResolvedValue(Result.succeed(updated));

    const updateTool = createUpdateCategoryTool({
      categoryService: mockCategoryService,
    });

    const input = {
      id: categoryId,
      name: "Renamed",
      type: "INCOME",
      excludeFromReports: true,
    } as const;

    // Act
    const result = await updateTool.invoke(input, { context: { userId } });

    // Assert
    expect(result).toEqual({ data: toCategoryDto(updated), success: true });

    expect(mockCategoryService.update).toHaveBeenCalledWith({
      id: categoryId,
      userId,
      input: {
        excludeFromReports: true,
        name: "Renamed",
        type: "INCOME",
      },
    });
  });

  // Validation failures

  it("throws when userId in context is not a valid UUID", async () => {
    // Arrange
    const updateTool = createUpdateCategoryTool({
      categoryService: mockCategoryService,
    });

    const input = {
      id: faker.string.uuid(),
      name: "Renamed",
    };

    // Act & Assert
    await expect(
      updateTool.invoke(input, { context: { userId: "not-a-uuid" } }),
    ).rejects.toThrow();

    expect(mockCategoryService.update).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails with service error unchanged", async () => {
    // Arrange
    // Category name already exists
    mockCategoryService.update.mockResolvedValue(
      Result.fail('Category "Groceries" already exists'),
    );

    const updateTool = createUpdateCategoryTool({
      categoryService: mockCategoryService,
    });

    const input = {
      id: faker.string.uuid(),
      name: "Groceries",
    };

    // Act
    const result = await updateTool.invoke(input, { context: { userId } });

    // Assert
    expect(result).toEqual({
      error: 'Category "Groceries" already exists',
      success: false,
    });
  });
});
