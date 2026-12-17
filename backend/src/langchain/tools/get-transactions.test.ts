import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { TransactionType } from "../../models/transaction";
import { TransactionRepository } from "../../ports/repositories/transaction-repository";
import { MAX_DATE_RANGE_DAYS } from "../../services/date-range-policy";
import {
  fakeExpense,
  fakeIncome,
  fakeTransaction,
} from "../../test-utils/models/transaction-fakes";
import { createMockTransactionRepository } from "../../test-utils/repositories/transaction-repository-mocks";
import { toDateString } from "../../types/date-string";
import { generateId, toId } from "../../types/id";
import { createGetTransactionsTool } from "./get-transactions";

describe("createGetTransactionsTool", () => {
  let mockTransactionRepository: Mocked<TransactionRepository>;
  const userId = generateId();

  beforeEach(() => {
    mockTransactionRepository = createMockTransactionRepository();
  });

  it("returns tool with correct name", () => {
    const transactionsTool = createGetTransactionsTool({
      transactionRepository: mockTransactionRepository,
    });

    expect(transactionsTool.name).toBe("get_transactions");
  });

  it("throws when userId in context is not valid UUID", async () => {
    const transactionsTool = createGetTransactionsTool({
      transactionRepository: mockTransactionRepository,
    });

    await expect(
      transactionsTool.invoke(
        { startDate: "2000-01-01", endDate: "2000-01-31" },
        { context: { userId: "not-a-uuid" } },
      ),
    ).rejects.toThrow();
  });

  it("rejects when startDate is after endDate", async () => {
    const transactionsTool = createGetTransactionsTool({
      transactionRepository: mockTransactionRepository,
    });

    const result = await transactionsTool.invoke(
      { startDate: "2000-01-20", endDate: "2000-01-10" },
      { context: { userId } },
    );

    expect(mockTransactionRepository.findManyByUserId).not.toHaveBeenCalled();
    expect(result).toEqual(Result.fail("startDate must not be after endDate"));
  });

  it("rejects when date range exceeds max period days", async () => {
    const transactionsTool = createGetTransactionsTool({
      transactionRepository: mockTransactionRepository,
    });

    const result = await transactionsTool.invoke(
      { startDate: "2000-01-01", endDate: "2001-01-02" },
      { context: { userId } },
    );

    expect(mockTransactionRepository.findManyByUserId).not.toHaveBeenCalled();
    expect(result).toEqual(
      Result.fail(`Date range must not exceed ${MAX_DATE_RANGE_DAYS} days`),
    );
  });

  it("filters by date range and returns transactions as JSON", async () => {
    const transactions = [fakeTransaction()];
    mockTransactionRepository.findManyByUserId.mockResolvedValue(transactions);

    const transactionsTool = createGetTransactionsTool({
      transactionRepository: mockTransactionRepository,
    });

    const result = await transactionsTool.invoke(
      { startDate: "2000-01-01", endDate: "2000-01-31" },
      { context: { userId } },
    );

    expect(Result.isSuccess(result)).toBe(true);
    expect(mockTransactionRepository.findManyByUserId).toHaveBeenCalledWith(
      userId,
      {
        dateAfter: toDateString("2000-01-01"),
        dateBefore: toDateString("2000-01-31"),
      },
    );
  });

  it("returns required fields only", async () => {
    const transactions = [
      fakeExpense({
        id: toId("transaction1"),
        accountId: toId("account1"),
        categoryId: toId("category1"),
        amount: 50,
        currency: "USD",
        date: toDateString("2024-01-15"),
        description: "Grocery shopping",
      }),
      fakeIncome({
        id: toId("transaction2"),
        accountId: toId("account2"),
        categoryId: toId("category2"),
        amount: 1000,
        currency: "USD",
        date: toDateString("2024-01-20"),
        description: "Salary",
      }),
    ];
    mockTransactionRepository.findManyByUserId.mockResolvedValue(transactions);

    const transactionsTool = createGetTransactionsTool({
      transactionRepository: mockTransactionRepository,
    });
    const result = await transactionsTool.invoke(
      { startDate: "2024-01-01", endDate: "2024-01-31" },
      { context: { userId } },
    );

    expect(result).toEqual(
      Result.succeed([
        {
          id: "transaction1",
          accountId: "account1",
          categoryId: "category1",
          type: TransactionType.EXPENSE,
          amount: 50,
          currency: "USD",
          date: toDateString("2024-01-15"),
          description: "Grocery shopping",
          transferId: undefined,
        },
        {
          id: "transaction2",
          accountId: "account2",
          categoryId: "category2",
          type: TransactionType.INCOME,
          amount: 1000,
          currency: "USD",
          date: toDateString("2024-01-20"),
          description: "Salary",
          transferId: undefined,
        },
      ]),
    );
  });

  it("filters by accountIds", async () => {
    const accountId = generateId();
    mockTransactionRepository.findManyByUserId.mockResolvedValue([]);

    const transactionsTool = createGetTransactionsTool({
      transactionRepository: mockTransactionRepository,
    });

    await transactionsTool.invoke(
      {
        startDate: "2000-01-10",
        endDate: "2000-01-20",
        accountIds: [accountId],
      },
      { context: { userId } },
    );

    expect(mockTransactionRepository.findManyByUserId).toHaveBeenCalledWith(
      userId,
      {
        dateAfter: toDateString("2000-01-10"),
        dateBefore: toDateString("2000-01-20"),
        accountIds: [accountId],
      },
    );
  });

  it("filters by categoryIds", async () => {
    const categoryId = generateId();
    mockTransactionRepository.findManyByUserId.mockResolvedValue([]);

    const transactionsTool = createGetTransactionsTool({
      transactionRepository: mockTransactionRepository,
    });

    await transactionsTool.invoke(
      {
        startDate: "2000-01-10",
        endDate: "2000-01-20",
        categoryIds: [categoryId],
      },
      { context: { userId } },
    );

    expect(mockTransactionRepository.findManyByUserId).toHaveBeenCalledWith(
      userId,
      {
        dateAfter: toDateString("2000-01-10"),
        dateBefore: toDateString("2000-01-20"),
        categoryIds: [categoryId],
      },
    );
  });

  it("filters by types", async () => {
    const types = [TransactionType.EXPENSE, TransactionType.INCOME];
    mockTransactionRepository.findManyByUserId.mockResolvedValue([]);

    const transactionsTool = createGetTransactionsTool({
      transactionRepository: mockTransactionRepository,
    });

    await transactionsTool.invoke(
      { startDate: "2000-01-10", endDate: "2000-01-20", types },
      { context: { userId } },
    );

    expect(mockTransactionRepository.findManyByUserId).toHaveBeenCalledWith(
      userId,
      {
        dateAfter: toDateString("2000-01-10"),
        dateBefore: toDateString("2000-01-20"),
        types,
      },
    );
  });

  it("filters by accountIds, categoryIds, and types", async () => {
    const accountId = generateId();
    const categoryId = generateId();
    const types = [TransactionType.EXPENSE, TransactionType.INCOME];
    mockTransactionRepository.findManyByUserId.mockResolvedValue([]);

    const transactionsTool = createGetTransactionsTool({
      transactionRepository: mockTransactionRepository,
    });

    await transactionsTool.invoke(
      {
        startDate: "2000-01-10",
        endDate: "2000-01-20",
        accountIds: [accountId],
        categoryIds: [categoryId],
        types,
      },
      { context: { userId } },
    );

    expect(mockTransactionRepository.findManyByUserId).toHaveBeenCalledWith(
      userId,
      {
        dateAfter: toDateString("2000-01-10"),
        dateBefore: toDateString("2000-01-20"),
        categoryIds: [categoryId],
        accountIds: [accountId],
        types,
      },
    );
  });
});
