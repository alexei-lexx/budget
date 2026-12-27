import { RequestContext } from "@mastra/core/request-context";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { TransactionService } from "../../ports/services/transaction-service";
import { fakeExpense } from "../../test-utils/models/transaction-fakes";
import { createMockTransactionService } from "../../test-utils/services/transaction-service-mocks";
import { toDateString } from "../../types/date-string";
import { Id, generateId } from "../../types/id";
import {
  CreateTransactionInput,
  createCreateTransactionTool,
} from "./create-transaction";

describe("createCreateTransactionTool", () => {
  const userId = generateId();
  const requestContext = new RequestContext<{ userId: Id }>([
    ["userId", userId],
  ]);
  const requiredInput: CreateTransactionInput = {
    accountId: generateId(),
    amount: 10,
    date: toDateString("2000-01-15"),
    type: "EXPENSE",
  };

  let mockTransactionService: Mocked<TransactionService>;
  let tool: ReturnType<typeof createCreateTransactionTool>;

  beforeEach(() => {
    mockTransactionService = createMockTransactionService();
    tool = createCreateTransactionTool({
      name: "some_name",
      transactionService: mockTransactionService,
    });
  });

  // Happy path

  it("returns tool with given name", () => {
    expect(tool.id).toBe("some_name");
  });

  it("passes input and user ID to service", async () => {
    // Arrange
    const input: CreateTransactionInput = {
      ...requiredInput,
      categoryId: generateId(),
      description: "Some description",
    };
    // Creates transaction.
    mockTransactionService.create.mockResolvedValue(
      Result.succeed(fakeExpense()),
    );

    // Act
    await tool.execute?.(input, { requestContext });

    // Assert
    expect(mockTransactionService.create).toHaveBeenCalledExactlyOnceWith(
      input,
      userId,
    );
  });

  it("returns created transaction with all possible optional fields", async () => {
    // Arrange
    const compoundTransaction = { id: generateId(), totalAmount: 100 };
    const created = fakeExpense({
      categoryId: generateId(),
      description: "Some description",
      compoundTransaction,
    });
    // Creates transaction with optional fields.
    mockTransactionService.create.mockResolvedValue(Result.succeed(created));

    // Act
    const output = await tool.execute?.(requiredInput, { requestContext });

    // Assert
    expect(output).toEqual({
      data: {
        id: created.id,
        accountId: created.accountId,
        categoryId: created.categoryId,
        type: created.type,
        amount: created.amount,
        currency: created.currency,
        date: created.date,
        description: "Some description",
        compoundTransaction,
      },
      success: true,
    });
  });

  it("returns created transaction without optional fields", async () => {
    // Arrange
    const created = fakeExpense({
      categoryId: undefined,
      description: undefined,
    });
    // Creates transaction without optional fields.
    mockTransactionService.create.mockResolvedValue(Result.succeed(created));

    // Act
    const output = await tool.execute?.(requiredInput, { requestContext });

    // Assert
    expect(output).toEqual({
      data: {
        id: created.id,
        accountId: created.accountId,
        type: created.type,
        amount: created.amount,
        currency: created.currency,
        date: created.date,
      },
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
    const output = await tool.execute?.(requiredInput, {
      requestContext: invalidContext,
    });

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: { fields: { userId: { errors: ["Invalid UUID"] } } },
    });

    expect(mockTransactionService.create).not.toHaveBeenCalled();
  });

  it("fails when input is invalid", async () => {
    // Act
    const output = await tool.execute?.(
      { ...requiredInput, amount: -10 },
      { requestContext },
    );

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: {
        fields: { amount: { errors: [expect.any(String)] } },
      },
    });

    expect(mockTransactionService.create).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails when service returns failure", async () => {
    // Arrange
    // Returns failure.
    mockTransactionService.create.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    // Act
    const output = await tool.execute?.(requiredInput, { requestContext });

    // Assert
    expect(output).toEqual({ error: "Something went wrong", success: false });
  });
});
