import { RequestContext } from "@mastra/core/request-context";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { toCategoryDto } from "../../agent-dtos/category-dto";
import { CategoryService } from "../../ports/services/category-service";
import { fakeCategory } from "../../test-utils/models/category-fakes";
import { createMockCategoryService } from "../../test-utils/services/category-service-mocks";
import { Id, generateId } from "../../types/id";
import {
  CreateCategoryInput,
  createCreateCategoryTool,
} from "./create-category";

describe("createCreateCategoryTool", () => {
  const userId = generateId();
  const requestContext = new RequestContext<{ userId: Id }>([
    ["userId", userId],
  ]);
  const validInput: CreateCategoryInput = {
    name: "Groceries",
    type: "EXPENSE",
    excludeFromReports: false,
  };

  let mockCategoryService: Mocked<CategoryService>;
  let tool: ReturnType<typeof createCreateCategoryTool>;

  beforeEach(() => {
    mockCategoryService = createMockCategoryService();
    tool = createCreateCategoryTool({ categoryService: mockCategoryService });
  });

  // Happy path

  it("returns tool with correct name", () => {
    expect(tool.id).toBe("create_category");
  });

  it("creates category included in reports", async () => {
    // Arrange
    const created = fakeCategory({ excludeFromReports: false });
    // Creates category.
    mockCategoryService.create.mockResolvedValue(Result.succeed(created));

    // Act
    const output = await tool.execute?.(validInput, { requestContext });

    // Assert
    expect(output).toEqual({
      data: toCategoryDto(created),
      success: true,
    });

    expect(mockCategoryService.create).toHaveBeenCalledExactlyOnceWith({
      userId,
      name: "Groceries",
      type: "EXPENSE",
      excludeFromReports: false,
    });
  });

  it("creates category excluded from reports", async () => {
    // Arrange
    const created = fakeCategory({ excludeFromReports: true });
    // Creates category.
    mockCategoryService.create.mockResolvedValue(Result.succeed(created));

    // Act
    const output = await tool.execute?.(
      { ...validInput, excludeFromReports: true },
      { requestContext },
    );

    // Assert
    expect(output).toEqual({
      data: toCategoryDto(created),
      success: true,
    });

    expect(mockCategoryService.create).toHaveBeenCalledExactlyOnceWith({
      userId,
      name: "Groceries",
      type: "EXPENSE",
      excludeFromReports: true,
    });
  });

  // Validation failures

  it("fails when user ID is not valid UUID", async () => {
    // Arrange
    const invalidContext = new RequestContext<{ userId: Id }>();
    // Accepts invalid user ID, unlike typed set().
    invalidContext.setRaw("userId", "not-a-uuid");

    // Act
    const output = await tool.execute?.(validInput, {
      requestContext: invalidContext,
    });

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: { fields: { userId: { errors: ["Invalid UUID"] } } },
    });

    expect(mockCategoryService.create).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails when service returns failure", async () => {
    // Arrange
    // Returns failure.
    mockCategoryService.create.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    // Act
    const output = await tool.execute?.(validInput, { requestContext });

    // Assert
    expect(output).toEqual({ error: "Something went wrong", success: false });
  });
});
