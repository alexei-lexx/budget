import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { toTransactionConnectionDto } from "../../agent-dtos/transaction-connection-dto";
import { TransactionType } from "../../models/transaction";
import { TransactionService } from "../../ports/services/transaction-service";
import { fakeExpense } from "../../test-utils/models/transaction-fakes";
import { fakeTransactionConnection } from "../../test-utils/services/transaction-service-fakes";
import { createMockTransactionService } from "../../test-utils/services/transaction-service-mocks";
import { toDateString } from "../../types/date-string";
import { Id, generateId, toId } from "../../types/id";
import { MAX_PAGE_SIZE } from "../../types/pagination";
import { createGetTransactionsTool, getTransactions } from "./get-transactions";
import { GUIDES } from "./guides";

const validGuideToken = GUIDES.basics.token;

describe("getTransactions", () => {
  let mockTransactionService: Mocked<TransactionService>;
  const userId = generateId();
  let deps: {
    transactionService: Mocked<TransactionService>;
    userId: Id;
  };

  beforeEach(() => {
    mockTransactionService = createMockTransactionService();
    deps = { transactionService: mockTransactionService, userId };
  });

  // Happy path

  it("requests first page of transactions in date range for given userId", async () => {
    // Arrange
    // Returns empty page.
    mockTransactionService.findManyPaginated.mockResolvedValue(
      Result.succeed(fakeTransactionConnection()),
    );

    // Act
    await getTransactions(
      {
        startDate: toDateString("2026-01-01"),
        endDate: toDateString("2026-01-31"),
        guideTokens: [validGuideToken],
      },
      deps,
    );

    // Assert
    expect(mockTransactionService.findManyPaginated).toHaveBeenCalledWith({
      userId,
      pagination: { first: MAX_PAGE_SIZE, after: undefined },
      filters: {
        dateAfter: "2026-01-01",
        dateBefore: "2026-01-31",
      },
    });
  });

  it("passes after, accountIds, categoryIds, and types through", async () => {
    // Arrange
    // Returns empty page.
    mockTransactionService.findManyPaginated.mockResolvedValue(
      Result.succeed(fakeTransactionConnection()),
    );

    // Act
    await getTransactions(
      {
        startDate: toDateString("2026-01-01"),
        endDate: toDateString("2026-01-31"),
        accountIds: [toId("account-1")],
        categoryIds: [toId("category-1")],
        types: ["EXPENSE"],
        after: "cursor-1",
        guideTokens: [validGuideToken],
      },
      deps,
    );

    // Assert
    expect(mockTransactionService.findManyPaginated).toHaveBeenCalledWith({
      userId,
      pagination: { first: MAX_PAGE_SIZE, after: "cursor-1" },
      filters: {
        dateAfter: "2026-01-01",
        dateBefore: "2026-01-31",
        accountIds: ["account-1"],
        categoryIds: ["category-1"],
        types: [TransactionType.EXPENSE],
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
    const result = await getTransactions(
      {
        startDate: toDateString("2026-01-01"),
        endDate: toDateString("2026-01-31"),
        guideTokens: [validGuideToken],
      },
      deps,
    );

    // Assert
    expect(result).toEqual(
      Result.succeed(toTransactionConnectionDto(connection)),
    );
  });

  // Validation failures

  it("fails without valid basics guide token and does not call service", async () => {
    // Act
    const result = await getTransactions(
      {
        startDate: toDateString("2026-01-01"),
        endDate: toDateString("2026-01-31"),
        guideTokens: [],
      },
      deps,
    );

    // Assert
    expect(result).toEqual(
      Result.fail(
        "Missing or invalid guide token for: basics. Reload the guide(s) and retry",
      ),
    );
    expect(mockTransactionService.findManyPaginated).not.toHaveBeenCalled();
  });

  it("does not disclose valid guide token in rejection message", async () => {
    // Act
    const result = await getTransactions(
      {
        startDate: toDateString("2026-01-01"),
        endDate: toDateString("2026-01-31"),
        guideTokens: [],
      },
      deps,
    );

    // Assert
    expect(result).toEqual(
      Result.fail(expect.not.stringContaining(validGuideToken)),
    );
  });

  // Dependency failures

  it("fails when service fails", async () => {
    // Arrange
    // Service returns failure.
    mockTransactionService.findManyPaginated.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    // Act
    const result = await getTransactions(
      {
        startDate: toDateString("2026-01-01"),
        endDate: toDateString("2026-01-31"),
        guideTokens: [validGuideToken],
      },
      deps,
    );

    // Assert
    expect(result).toEqual(Result.fail("Something went wrong"));
  });

  it("fails when service throws", async () => {
    // Arrange
    // Service throws unexpected error.
    mockTransactionService.findManyPaginated.mockRejectedValue(
      new Error("Something went wrong"),
    );

    // Act
    const promise = getTransactions(
      {
        startDate: toDateString("2026-01-01"),
        endDate: toDateString("2026-01-31"),
        guideTokens: [validGuideToken],
      },
      deps,
    );

    // Assert
    await expect(promise).rejects.toThrow("Something went wrong");
  });
});

describe("createGetTransactionsTool", () => {
  // Validation failures

  it("fails input validation when after is empty", () => {
    // Arrange
    const transactionsTool = createGetTransactionsTool({
      transactionService: createMockTransactionService(),
      userId: generateId(),
    });

    // Act
    const parsed = transactionsTool.inputSchema.safeParse({
      startDate: "2026-01-01",
      endDate: "2026-01-31",
      after: "",
      guideTokens: [validGuideToken],
    });

    // Assert
    expect(parsed.success).toBe(false);
  });
});
