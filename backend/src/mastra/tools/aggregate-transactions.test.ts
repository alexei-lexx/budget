import { RequestContext } from "@mastra/core/request-context";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { TransactionType } from "../../models/transaction";
import { AggregateTransactionsService } from "../../ports/services/aggregate-transactions-service";
import { createMockAggregateTransactionsService } from "../../test-utils/services/aggregate-transactions-service-mocks";
import { Id, generateId, toId } from "../../types/id";
import { createAggregateTransactionsTool } from "./aggregate-transactions";

describe("createAggregateTransactionsTool", () => {
  const userId = generateId();
  const requestContext = new RequestContext<{ userId: Id }>([
    ["userId", userId],
  ]);
  const requiredInput = {
    startDate: "2026-01-01",
    endDate: "2026-01-31",
    includeTransactionsExcludedFromReports: true,
  };

  let mockAggregateTransactionsService: Mocked<AggregateTransactionsService>;
  let tool: ReturnType<typeof createAggregateTransactionsTool>;

  beforeEach(() => {
    mockAggregateTransactionsService = createMockAggregateTransactionsService();
    tool = createAggregateTransactionsTool({
      aggregateTransactionsService: mockAggregateTransactionsService,
    });
  });

  // Happy path

  it("returns tool with correct name", () => {
    expect(tool.id).toBe("aggregate_transactions");
  });

  it("passes input and user ID to service", async () => {
    // Arrange
    const input = {
      startDate: "2026-01-01",
      endDate: "2026-01-31",
      accountIds: [toId("account-1")],
      categoryIds: [toId("category-1")],
      includeUncategorized: true,
      types: [TransactionType.EXPENSE],
      includeTransactionsExcludedFromReports: false,
      groupBy: "ACCOUNT" as const,
    };
    // Returns empty aggregation.
    mockAggregateTransactionsService.call.mockResolvedValue(Result.succeed([]));

    // Act
    await tool.execute?.(input, { requestContext });

    // Assert
    expect(
      mockAggregateTransactionsService.call,
    ).toHaveBeenCalledExactlyOnceWith({ userId, ...input });
  });

  it("omits optional fields that model did not send", async () => {
    // Arrange
    // Returns empty aggregation.
    mockAggregateTransactionsService.call.mockResolvedValue(Result.succeed([]));

    // Act
    await tool.execute?.(requiredInput, { requestContext });

    // Assert
    expect(
      mockAggregateTransactionsService.call,
    ).toHaveBeenCalledExactlyOnceWith({ userId, ...requiredInput });
  });

  it("omits includeUncategorized when it is false", async () => {
    // Arrange
    // Returns empty aggregation.
    mockAggregateTransactionsService.call.mockResolvedValue(Result.succeed([]));

    // Act
    await tool.execute?.(
      { ...requiredInput, includeUncategorized: false },
      { requestContext },
    );

    // Assert
    expect(
      mockAggregateTransactionsService.call,
    ).toHaveBeenCalledExactlyOnceWith(
      expect.not.objectContaining({ includeUncategorized: expect.anything() }),
    );
  });

  it.each([
    { groupBy: "ACCOUNT" as const, group: { accountId: toId("account-1") } },
    { groupBy: "CATEGORY" as const, group: { categoryId: toId("category-1") } },
    { groupBy: "CATEGORY" as const, group: { categoryId: null } },
    { groupBy: "MONTH" as const, group: { month: "2026-01" } },
  ])("returns items grouped by $groupBy with $group", async (testCase) => {
    // Arrange
    const items = [
      {
        type: TransactionType.EXPENSE,
        currency: "USD",
        ...testCase.group,
        sum: 897.5,
        count: 16,
        min: 12,
        max: 220,
      },
    ];
    // Returns one group.
    mockAggregateTransactionsService.call.mockResolvedValue(
      Result.succeed(items),
    );

    // Act
    const output = await tool.execute?.(
      { ...requiredInput, groupBy: testCase.groupBy },
      { requestContext },
    );

    // Assert
    expect(output).toEqual({ data: items, success: true });
  });

  // Validation failures

  it("fails when user ID is not valid UUID", async () => {
    // Arrange
    const invalidContext = new RequestContext<{ userId: Id }>();
    // Accepts invalid user ID, unlike typed set().
    invalidContext.setRaw("userId", "not-a-uuid");

    // Act
    const output = await tool.execute?.(requiredInput, {
      requestContext: invalidContext,
    });

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: { fields: { userId: { errors: ["Invalid UUID"] } } },
    });

    expect(mockAggregateTransactionsService.call).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails when service returns failure", async () => {
    // Arrange
    // Returns failure.
    mockAggregateTransactionsService.call.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    // Act
    const output = await tool.execute?.(requiredInput, { requestContext });

    // Assert
    expect(output).toEqual({ error: "Something went wrong", success: false });
  });
});
