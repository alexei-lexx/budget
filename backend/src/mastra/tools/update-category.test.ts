import { RequestContext } from "@mastra/core/request-context";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { toCategoryDto } from "../../agent-dtos/category-dto";
import { CategoryService } from "../../ports/services/category-service";
import { fakeCategory } from "../../test-utils/models/category-fakes";
import { createMockCategoryService } from "../../test-utils/services/category-service-mocks";
import { Id, generateId } from "../../types/id";
import {
  UpdateCategoryInput,
  createUpdateCategoryTool,
} from "./update-category";

describe("createUpdateCategoryTool", () => {
  const userId = generateId();
  const requestContext = new RequestContext<{ userId: Id }>([
    ["userId", userId],
  ]);
  const id = generateId();
  const validInput: UpdateCategoryInput = { id, name: "Renamed" };

  let mockCategoryService: Mocked<CategoryService>;
  let tool: ReturnType<typeof createUpdateCategoryTool>;

  beforeEach(() => {
    mockCategoryService = createMockCategoryService();
    tool = createUpdateCategoryTool({ categoryService: mockCategoryService });
  });

  // Happy path

  it("returns tool with correct name", () => {
    expect(tool.id).toBe("update_category");
  });

  it("updates report exclusion", async () => {
    // Arrange
    const updated = fakeCategory();
    // Updates category.
    mockCategoryService.update.mockResolvedValue(Result.succeed(updated));

    // Act
    const output = await tool.execute?.(
      { id, excludeFromReports: true },
      { requestContext },
    );

    // Assert
    expect(output).toEqual({
      data: toCategoryDto(updated),
      success: true,
    });

    expect(mockCategoryService.update).toHaveBeenCalledExactlyOnceWith({
      id,
      userId,
      input: { excludeFromReports: true },
    });
  });

  it("updates name", async () => {
    // Arrange
    const updated = fakeCategory();
    // Updates category.
    mockCategoryService.update.mockResolvedValue(Result.succeed(updated));

    // Act
    const output = await tool.execute?.(
      { id, name: "Renamed" },
      { requestContext },
    );

    // Assert
    expect(output).toEqual({
      data: toCategoryDto(updated),
      success: true,
    });

    expect(mockCategoryService.update).toHaveBeenCalledExactlyOnceWith({
      id,
      userId,
      input: { name: "Renamed" },
    });
  });

  it("updates type", async () => {
    // Arrange
    const updated = fakeCategory();
    // Updates category.
    mockCategoryService.update.mockResolvedValue(Result.succeed(updated));

    // Act
    const output = await tool.execute?.(
      { id, type: "INCOME" },
      { requestContext },
    );

    // Assert
    expect(output).toEqual({
      data: toCategoryDto(updated),
      success: true,
    });

    expect(mockCategoryService.update).toHaveBeenCalledExactlyOnceWith({
      id,
      userId,
      input: { type: "INCOME" },
    });
  });

  it("updates all fields", async () => {
    // Arrange
    const updated = fakeCategory();
    // Updates category.
    mockCategoryService.update.mockResolvedValue(Result.succeed(updated));

    // Act
    const output = await tool.execute?.(
      { id, name: "Renamed", type: "INCOME", excludeFromReports: true },
      { requestContext },
    );

    // Assert
    expect(output).toEqual({
      data: toCategoryDto(updated),
      success: true,
    });

    expect(mockCategoryService.update).toHaveBeenCalledExactlyOnceWith({
      id,
      userId,
      input: { name: "Renamed", type: "INCOME", excludeFromReports: true },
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

    expect(mockCategoryService.update).not.toHaveBeenCalled();
  });

  it("fails when input has isArchived", async () => {
    // Arrange
    const input = { ...validInput, isArchived: true };

    // Act
    const output = await tool.execute?.(input, { requestContext });

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: { errors: [expect.stringContaining("isArchived")] },
    });

    expect(mockCategoryService.update).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails when service returns failure", async () => {
    // Arrange
    // Returns failure.
    mockCategoryService.update.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    // Act
    const output = await tool.execute?.(validInput, { requestContext });

    // Assert
    expect(output).toEqual({ error: "Something went wrong", success: false });
  });
});
