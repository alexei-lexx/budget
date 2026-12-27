import { RequestContext } from "@mastra/core/request-context";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { CategoryService } from "../../ports/services/category-service";
import { fakeCategory } from "../../test-utils/models/category-fakes";
import { createMockCategoryService } from "../../test-utils/services/category-service-mocks";
import { DateString, toDateString } from "../../types/date-string";
import { Id, generateId } from "../../types/id";
import { createGetCategoriesTool } from "./get-categories";

describe("createGetCategoriesTool", () => {
  const userId = generateId();
  const today = toDateString("2000-01-02");
  const requestContext = new RequestContext<{ today: DateString; userId: Id }>([
    ["today", today],
    ["userId", userId],
  ]);

  let mockCategoryService: Mocked<CategoryService>;
  let tool: ReturnType<typeof createGetCategoriesTool>;

  beforeEach(() => {
    mockCategoryService = createMockCategoryService();
    tool = createGetCategoriesTool({ categoryService: mockCategoryService });
  });

  // Happy path

  it("returns tool with correct name", () => {
    expect(tool.id).toBe("get_categories");
  });

  it("passes user ID, scope, and today to service", async () => {
    // Arrange
    // Returns no categories.
    mockCategoryService.findManyWithKeywords.mockResolvedValue(
      Result.succeed([]),
    );

    // Act
    await tool.execute?.({ scope: "ALL" }, { requestContext });

    // Assert
    expect(
      mockCategoryService.findManyWithKeywords,
    ).toHaveBeenCalledExactlyOnceWith({ userId, scope: "ALL", today });
  });

  it("returns required fields with keywords", async () => {
    // Arrange
    const groceries = fakeCategory({
      name: "Groceries",
      type: "EXPENSE",
      isArchived: false,
    });
    const salary = fakeCategory({
      name: "Salary",
      type: "INCOME",
      isArchived: true,
    });
    // Returns category with keywords and category without them.
    mockCategoryService.findManyWithKeywords.mockResolvedValue(
      Result.succeed([
        { category: groceries, keywords: ["whole foods", "costco"] },
        { category: salary, keywords: [] },
      ]),
    );

    // Act
    const output = await tool.execute?.({ scope: "ALL" }, { requestContext });

    // Assert
    expect(output).toEqual({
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
    // Returns no categories.
    mockCategoryService.findManyWithKeywords.mockResolvedValue(
      Result.succeed([]),
    );

    // Act
    const output = await tool.execute?.({ scope: "ALL" }, { requestContext });

    // Assert
    expect(output).toEqual({ data: [], success: true });
  });

  // Validation failures

  it("fails when user ID is not valid UUID", async () => {
    // Arrange
    const invalidContext = new RequestContext<{
      today: DateString;
      userId: Id;
    }>([["today", today]]);
    // Accepts invalid user ID, unlike typed set().
    invalidContext.setRaw("userId", "not-a-uuid");

    // Act
    const output = await tool.execute?.(
      { scope: "ALL" },
      { requestContext: invalidContext },
    );

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: { fields: { userId: { errors: ["Invalid UUID"] } } },
    });

    expect(mockCategoryService.findManyWithKeywords).not.toHaveBeenCalled();
  });

  it("fails when today is not valid date", async () => {
    // Arrange
    const invalidContext = new RequestContext<{
      today: DateString;
      userId: Id;
    }>([["userId", userId]]);
    // Accepts invalid date, unlike typed set().
    invalidContext.setRaw("today", "not-a-date");

    // Act
    const output = await tool.execute?.(
      { scope: "ALL" },
      { requestContext: invalidContext },
    );

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: { fields: { today: { errors: ["Invalid ISO date"] } } },
    });

    expect(mockCategoryService.findManyWithKeywords).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails when service returns failure", async () => {
    // Arrange
    // Returns failure.
    mockCategoryService.findManyWithKeywords.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    // Act
    const output = await tool.execute?.({ scope: "ALL" }, { requestContext });

    // Assert
    expect(output).toEqual({ error: "Something went wrong", success: false });
  });
});
