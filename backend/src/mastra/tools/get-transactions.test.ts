import { RequestContext } from "@mastra/core/request-context";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { toTransactionConnectionDto } from "../../agent-dtos/transaction-connection-dto";
import { TransactionType } from "../../models/transaction";
import { TransactionService } from "../../ports/services/transaction-service";
import {
  fakeExpense,
  fakeTransferOut,
} from "../../test-utils/models/transaction-fakes";
import { fakeTransactionConnection } from "../../test-utils/services/transaction-service-fakes";
import { createMockTransactionService } from "../../test-utils/services/transaction-service-mocks";
import { Id, generateId } from "../../types/id";
import { MAX_PAGE_SIZE } from "../../types/pagination";
import { createGetTransactionsTool } from "./get-transactions";

describe("createGetTransactionsTool", () => {
  const userId = generateId();
  const requestContext = new RequestContext<{ userId: Id }>([
    ["userId", userId],
  ]);
  const dateRange = { startDate: "2000-01-01", endDate: "2000-01-31" };

  let mockTransactionService: Mocked<TransactionService>;
  let tool: ReturnType<typeof createGetTransactionsTool>;

  beforeEach(() => {
    mockTransactionService = createMockTransactionService();
    tool = createGetTransactionsTool({
      transactionService: mockTransactionService,
    });
  });

  // Happy path

  it("returns tool with correct name", () => {
    expect(tool.id).toBe("get_transactions");
  });

  it("requests first page of transactions in date range", async () => {
    // Arrange
    // Returns empty page.
    mockTransactionService.findManyPaginated.mockResolvedValue(
      Result.succeed(fakeTransactionConnection()),
    );

    // Act
    await tool.execute?.(dateRange, { requestContext });

    // Assert
    expect(
      mockTransactionService.findManyPaginated,
    ).toHaveBeenCalledExactlyOnceWith({
      userId,
      pagination: { first: MAX_PAGE_SIZE, after: undefined },
      filters: { dateAfter: "2000-01-01", dateBefore: "2000-01-31" },
    });
  });

  it("passes after, accountIds, categoryIds, and types to service", async () => {
    // Arrange
    const accountId = generateId();
    const categoryId = generateId();
    const types = [TransactionType.EXPENSE, TransactionType.INCOME];
    // Returns empty page.
    mockTransactionService.findManyPaginated.mockResolvedValue(
      Result.succeed(fakeTransactionConnection()),
    );

    // Act
    await tool.execute?.(
      {
        ...dateRange,
        accountIds: [accountId],
        categoryIds: [categoryId],
        types,
        after: "cursor-1",
      },
      { requestContext },
    );

    // Assert
    expect(
      mockTransactionService.findManyPaginated,
    ).toHaveBeenCalledExactlyOnceWith({
      userId,
      pagination: { first: MAX_PAGE_SIZE, after: "cursor-1" },
      filters: {
        dateAfter: "2000-01-01",
        dateBefore: "2000-01-31",
        accountIds: [accountId],
        categoryIds: [categoryId],
        types,
      },
    });
  });

  it("returns transactions and pageInfo", async () => {
    // Arrange
    const connection = fakeTransactionConnection({
      transactions: [fakeExpense()],
      pageInfo: { hasNextPage: true },
    });
    // Returns page with one transaction and more pages after it.
    mockTransactionService.findManyPaginated.mockResolvedValue(
      Result.succeed(connection),
    );

    // Act
    const output = await tool.execute?.(dateRange, { requestContext });

    // Assert
    expect(output).toEqual({
      data: toTransactionConnectionDto(connection),
      success: true,
    });
  });

  it("returns transfer with transferId", async () => {
    // Arrange
    const transfer = fakeTransferOut();
    // Returns page with one transfer.
    mockTransactionService.findManyPaginated.mockResolvedValue(
      Result.succeed(fakeTransactionConnection({ transactions: [transfer] })),
    );

    // Act
    const output = await tool.execute?.(dateRange, { requestContext });

    // Assert
    expect(output).toMatchObject({
      data: {
        transactions: [
          {
            id: transfer.id,
            type: "TRANSFER_OUT",
            transferId: transfer.transferId,
          },
        ],
      },
      success: true,
    });
  });

  it("returns empty page without endCursor", async () => {
    // Arrange
    // Returns empty page.
    mockTransactionService.findManyPaginated.mockResolvedValue(
      Result.succeed(fakeTransactionConnection()),
    );

    // Act
    const output = await tool.execute?.(dateRange, { requestContext });

    // Assert
    expect(output).toEqual({
      data: { transactions: [], pageInfo: { hasNextPage: false } },
      success: true,
    });
  });

  // Validation failures

  it("fails when user ID is not valid UUID", async () => {
    // Arrange
    const invalidContext = new RequestContext<{ userId: Id }>();
    // Accepts invalid user ID, unlike typed set().
    invalidContext.setRaw("userId", "not-a-uuid");

    // Act
    const output = await tool.execute?.(dateRange, {
      requestContext: invalidContext,
    });

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: { fields: { userId: { errors: ["Invalid UUID"] } } },
    });

    expect(mockTransactionService.findManyPaginated).not.toHaveBeenCalled();
  });

  it("fails when after is empty", async () => {
    // Act
    const output = await tool.execute?.(
      { ...dateRange, after: "" },
      { requestContext },
    );

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: { fields: { after: { errors: [expect.any(String)] } } },
    });

    expect(mockTransactionService.findManyPaginated).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails when service returns failure", async () => {
    // Arrange
    // Returns failure.
    mockTransactionService.findManyPaginated.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    // Act
    const output = await tool.execute?.(dateRange, { requestContext });

    // Assert
    expect(output).toEqual({ error: "Something went wrong", success: false });
  });

  it("propagates error from service", async () => {
    // Arrange
    // Throws unexpected error.
    mockTransactionService.findManyPaginated.mockRejectedValue(
      new Error("Something went wrong"),
    );

    // Act & Assert
    await expect(tool.execute?.(dateRange, { requestContext })).rejects.toThrow(
      "Something went wrong",
    );
  });
});
