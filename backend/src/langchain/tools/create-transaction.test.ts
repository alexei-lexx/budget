import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { TransactionService } from "../../ports/services/transaction-service";
import { fakeTransaction } from "../../test-utils/models/transaction-fakes";
import { createMockTransactionService } from "../../test-utils/services/transaction-service-mocks";
import { toDateString } from "../../types/date-string";
import { generateId } from "../../types/id";
import {
  CreateTransactionInput,
  createCreateTransactionTool,
} from "./create-transaction";

describe("createCreateTransactionTool", () => {
  let mockTransactionService: Mocked<TransactionService>;
  const userId = generateId();

  beforeEach(() => {
    mockTransactionService = createMockTransactionService();
  });

  it("returns tool with given name", () => {
    const createTool = createCreateTransactionTool({
      name: "create_transaction",
      transactionService: mockTransactionService,
    });

    expect(createTool.name).toBe("create_transaction");
  });

  it("throws when userId in context is not a valid UUID", async () => {
    const createTool = createCreateTransactionTool({
      name: "create_transaction",
      transactionService: mockTransactionService,
    });

    const input: CreateTransactionInput = {
      accountId: generateId(),
      amount: 10,
      date: toDateString("2000-01-15"),
      type: "EXPENSE",
    };

    await expect(
      createTool.invoke(input, { context: { userId: "not-a-uuid" } }),
    ).rejects.toThrow();
  });

  it("calls create with correct input and returns created transaction", async () => {
    const created = fakeTransaction();
    mockTransactionService.create.mockResolvedValue(Result.succeed(created));

    const createTool = createCreateTransactionTool({
      name: "create_transaction",
      transactionService: mockTransactionService,
    });

    const input: CreateTransactionInput = {
      accountId: generateId(),
      amount: 123.45,
      categoryId: generateId(),
      date: toDateString("2000-01-15"),
      description: "Some description",
      type: "EXPENSE",
    };

    const result = await createTool.invoke(input, { context: { userId } });

    expect(mockTransactionService.create).toHaveBeenCalledWith(input, userId);
    expect(result).toEqual(
      Result.succeed({
        id: created.id,
        accountId: created.accountId,
        amount: created.amount,
        categoryId: created.categoryId,
        currency: created.currency,
        date: created.date,
        description: created.description,
        type: created.type,
      }),
    );
  });
});
