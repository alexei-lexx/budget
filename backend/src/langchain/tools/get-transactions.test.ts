import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { toTransactionConnectionDto } from "../../agent-dtos/transaction-connection-dto";
import { TransactionType } from "../../models/transaction";
import { TransactionService } from "../../ports/services/transaction-service";
import { fakeExpense } from "../../test-utils/models/transaction-fakes";
import { fakeTransactionConnection } from "../../test-utils/services/transaction-service-fakes";
import { createMockTransactionService } from "../../test-utils/services/transaction-service-mocks";
import { toDateString } from "../../types/date-string";
import { generateId } from "../../types/id";
import { MAX_PAGE_SIZE } from "../../types/pagination";
import { createGetTransactionsTool } from "./get-transactions";

describe("createGetTransactionsTool", () => {
  let mockTransactionService: Mocked<TransactionService>;
  const userId = generateId();

  beforeEach(() => {
    mockTransactionService = createMockTransactionService();
  });

  // Happy path

  it("returns tool with correct name", () => {
    const transactionsTool = createGetTransactionsTool({
      transactionService: mockTransactionService,
    });

    expect(transactionsTool.name).toBe("get_transactions");
  });

  it("requests first page of transactions in date range for context userId", async () => {
    // Arrange
    // Returns empty page.
    mockTransactionService.findManyPaginated.mockResolvedValue(
      Result.succeed(fakeTransactionConnection()),
    );
    const transactionsTool = createGetTransactionsTool({
      transactionService: mockTransactionService,
    });

    // Act
    await transactionsTool.invoke(
      { startDate: "2000-01-01", endDate: "2000-01-31" },
      { context: { userId } },
    );

    // Assert
    expect(mockTransactionService.findManyPaginated).toHaveBeenCalledWith({
      userId,
      pagination: { first: MAX_PAGE_SIZE, after: undefined },
      filters: {
        dateAfter: toDateString("2000-01-01"),
        dateBefore: toDateString("2000-01-31"),
      },
    });
  });

  it("passes after, accountIds, categoryIds, and types through", async () => {
    // Arrange
    const accountId = generateId();
    const categoryId = generateId();
    const types = [TransactionType.EXPENSE, TransactionType.INCOME];
    // Returns empty page.
    mockTransactionService.findManyPaginated.mockResolvedValue(
      Result.succeed(fakeTransactionConnection()),
    );
    const transactionsTool = createGetTransactionsTool({
      transactionService: mockTransactionService,
    });

    // Act
    await transactionsTool.invoke(
      {
        startDate: "2000-01-10",
        endDate: "2000-01-20",
        accountIds: [accountId],
        categoryIds: [categoryId],
        types,
        after: "cursor-1",
      },
      { context: { userId } },
    );

    // Assert
    expect(mockTransactionService.findManyPaginated).toHaveBeenCalledWith({
      userId,
      pagination: { first: MAX_PAGE_SIZE, after: "cursor-1" },
      filters: {
        dateAfter: toDateString("2000-01-10"),
        dateBefore: toDateString("2000-01-20"),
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
    const transactionsTool = createGetTransactionsTool({
      transactionService: mockTransactionService,
    });

    // Act
    const result = await transactionsTool.invoke(
      { startDate: "2024-01-01", endDate: "2024-01-31" },
      { context: { userId } },
    );

    // Assert
    expect(result).toEqual({
      data: toTransactionConnectionDto(connection),
      success: true,
    });
  });

  // Validation failures

  it("fails when userId in context is not valid UUID", async () => {
    // Arrange
    const transactionsTool = createGetTransactionsTool({
      transactionService: mockTransactionService,
    });

    // Act & Assert
    await expect(
      transactionsTool.invoke(
        { startDate: "2000-01-01", endDate: "2000-01-31" },
        { context: { userId: "not-a-uuid" } },
      ),
    ).rejects.toThrow();
  });

  it("fails when after is empty", async () => {
    // Arrange
    const transactionsTool = createGetTransactionsTool({
      transactionService: mockTransactionService,
    });

    // Act & Assert
    await expect(
      transactionsTool.invoke(
        { startDate: "2000-01-01", endDate: "2000-01-31", after: "" },
        { context: { userId } },
      ),
    ).rejects.toThrow();
    expect(mockTransactionService.findManyPaginated).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails when service fails", async () => {
    // Arrange
    // Service returns failure.
    mockTransactionService.findManyPaginated.mockResolvedValue(
      Result.fail("Something went wrong"),
    );
    const transactionsTool = createGetTransactionsTool({
      transactionService: mockTransactionService,
    });

    // Act
    const result = await transactionsTool.invoke(
      { startDate: "2000-01-10", endDate: "2000-01-20" },
      { context: { userId } },
    );

    // Assert
    expect(result).toEqual({ error: "Something went wrong", success: false });
  });

  it("fails when service throws", async () => {
    // Arrange
    // Service throws unexpected error.
    mockTransactionService.findManyPaginated.mockRejectedValue(
      new Error("Something went wrong"),
    );
    const transactionsTool = createGetTransactionsTool({
      transactionService: mockTransactionService,
    });

    // Act & Assert
    await expect(
      transactionsTool.invoke(
        { startDate: "2000-01-01", endDate: "2000-01-31" },
        { context: { userId } },
      ),
    ).rejects.toThrow("Something went wrong");
  });
});
