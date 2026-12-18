import { faker } from "@faker-js/faker";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { CategoryService } from "../../ports/services/category-service";
import { fakeCategory } from "../../test-utils/models/category-fakes";
import { createMockCategoryService } from "../../test-utils/services/category-service-mocks";
import { Id, generateId } from "../../types/id";
import { GUIDES } from "./guides";
import { updateCategory } from "./update-category";

describe("updateCategory", () => {
  let mockCategoryService: Mocked<CategoryService>;
  const userId = generateId();
  let deps: { categoryService: Mocked<CategoryService>; userId: Id };

  const validGuideToken = GUIDES.basics.token;

  beforeEach(() => {
    mockCategoryService = createMockCategoryService();
    deps = { categoryService: mockCategoryService, userId };
  });

  // Happy path

  it("updates category and returns updated fields", async () => {
    // Arrange
    const updated = fakeCategory({
      name: "Renamed Category",
      type: "INCOME",
      excludeFromReports: true,
      isArchived: false,
    });
    // Persists and returns updated category
    mockCategoryService.update.mockResolvedValue(Result.succeed(updated));

    // Act
    const result = await updateCategory(
      {
        id: updated.id,
        name: "Renamed Category",
        type: "INCOME",
        excludeFromReports: true,
        guideTokens: [validGuideToken],
      },
      deps,
    );

    // Assert
    expect(result).toEqual(
      Result.succeed({
        id: updated.id,
        name: "Renamed Category",
        type: "INCOME",
        excludeFromReports: true,
        isArchived: false,
      }),
    );
    expect(mockCategoryService.update).toHaveBeenCalledWith({
      id: updated.id,
      userId,
      input: {
        name: "Renamed Category",
        type: "INCOME",
        excludeFromReports: true,
      },
    });
  });

  it("passes only supplied fields to service", async () => {
    // Arrange
    const categoryId = generateId();
    // Persists and returns updated category
    mockCategoryService.update.mockResolvedValue(
      Result.succeed(fakeCategory()),
    );

    // Act
    await updateCategory(
      { id: categoryId, name: "Renamed Only", guideTokens: [validGuideToken] },
      deps,
    );

    // Assert
    expect(mockCategoryService.update).toHaveBeenCalledWith({
      id: categoryId,
      userId,
      input: { name: "Renamed Only" },
    });
  });

  // Validation failures

  it("rejects without valid basics guide token and does not call service", async () => {
    // Act
    const result = await updateCategory(
      { id: generateId(), name: "Renamed Only", guideTokens: [] },
      deps,
    );

    // Assert
    expect(result).toEqual(
      Result.fail(
        "Missing or invalid guide token for: basics. Reload the guide(s) and retry",
      ),
    );
    expect(mockCategoryService.update).not.toHaveBeenCalled();
  });

  it("does not disclose valid guide token in rejection message", async () => {
    // Act
    const result = await updateCategory(
      { id: generateId(), name: "Renamed Only", guideTokens: [] },
      deps,
    );

    // Assert
    expect(result).toEqual(
      Result.fail(expect.not.stringContaining(validGuideToken)),
    );
  });

  // Dependency failures

  it("fails with service error unchanged", async () => {
    // Arrange
    // Category name already exists
    mockCategoryService.update.mockResolvedValue(
      Result.fail('Category "Groceries" already exists'),
    );

    // Act
    const result = await updateCategory(
      {
        id: generateId(),
        name: "Groceries",
        guideTokens: [validGuideToken],
      },
      deps,
    );

    // Assert
    expect(result).toEqual(Result.fail('Category "Groceries" already exists'));
  });

  it("propagates error when service throws", async () => {
    // Arrange
    // Category service rejects
    const errorMessage = faker.lorem.sentence();
    mockCategoryService.update.mockRejectedValue(new Error(errorMessage));

    // Act
    const promise = updateCategory(
      {
        id: generateId(),
        name: "Renamed Category",
        guideTokens: [validGuideToken],
      },
      deps,
    );

    // Assert
    await expect(promise).rejects.toThrow(errorMessage);
  });
});
