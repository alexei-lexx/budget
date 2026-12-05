import { faker } from "@faker-js/faker";
import { RunCollectorCallbackHandler } from "@langchain/core/tracers/run_collector";
import { Result } from "effect";
import { AIMessage, ToolMessage, fakeModel } from "langchain";
import { type Mocked, beforeEach, describe, expect, it, vi } from "vitest";
import { TransactionType } from "../../models/transaction";
import { TransactionService } from "../../services/transaction-service";
import { fakeTransaction } from "../../utils/test-utils/models/transaction-fakes";
import { createMockLogger } from "../../utils/test-utils/providers/logger-mocks";
import { createMockTransactionRepository } from "../../utils/test-utils/repositories/transaction-repository-mocks";
import { createMockAccountService } from "../../utils/test-utils/services/account-service-mocks";
import { createMockAggregateTransactionsService } from "../../utils/test-utils/services/aggregate-transactions-service-mocks";
import { createMockCategoryService } from "../../utils/test-utils/services/category-service-mocks";
import { createMockTransactionService } from "../../utils/test-utils/services/transaction-service-mocks";
import { CREATE_TRANSACTION_TOOL_NAME } from "../tools/create-transaction";
import { toTransactionDto } from "../tools/transaction-dto";
import {
  VOICE_INPUT_SUBPROMPT,
  createCreateTransactionAgent,
} from "./create-transaction-agent";

describe("createCreateTransactionAgent", () => {
  let deps: Parameters<typeof createCreateTransactionAgent>[0];
  let agent: ReturnType<typeof createCreateTransactionAgent>;
  let mockModel: ReturnType<typeof fakeModel>;
  let mockTransactionService: Mocked<TransactionService>;

  const baseContext = {
    today: "2000-01-02",
    userId: faker.string.uuid(),
  };

  const messages = [{ role: "user", content: "coffee $5" }];

  beforeEach(() => {
    vi.clearAllMocks();

    mockModel = fakeModel();
    mockTransactionService = createMockTransactionService();

    deps = {
      model: mockModel,
      accountService: createMockAccountService(),
      aggregateTransactionsService: createMockAggregateTransactionsService(),
      categoryService: createMockCategoryService(),
      logger: createMockLogger(),
      transactionRepository: createMockTransactionRepository(),
      transactionService: mockTransactionService,
    };

    agent = createCreateTransactionAgent(deps);
  });

  // Happy path

  it("is named create-transaction-agent", async () => {
    // Arrange
    const runCollector = new RunCollectorCallbackHandler();

    // Model emits final text without tool calls
    mockModel.respond(new AIMessage("OK"));

    // Act
    await agent.invoke(
      { messages },
      { context: baseContext, callbacks: [runCollector] },
    );

    // Assert
    expect(runCollector.tracedRuns.map((run) => run.name)).toEqual([
      "create-transaction-agent",
    ]);
  });

  it("creates transaction", async () => {
    // Arrange
    const createdTransaction = fakeTransaction();

    // Persists and returns created transaction
    mockTransactionService.createTransaction.mockResolvedValue(
      Result.succeed(createdTransaction),
    );

    // Model calls create_transaction tool
    mockModel.respondWithTools([
      {
        name: CREATE_TRANSACTION_TOOL_NAME,
        args: {
          amount: 5,
          accountId: faker.string.uuid(),
          date: "2000-01-02",
          type: TransactionType.EXPENSE,
        },
      },
    ]);

    // Model emits final text after tool result
    mockModel.respond(new AIMessage("Transaction created successfully"));

    // Act
    const result = await agent.invoke({ messages }, { context: baseContext });

    // Assert
    const lastMessage = result.messages.at(-1);
    expect(lastMessage?.content).toContain("Transaction created successfully");
    expect(mockTransactionService.createTransaction).toHaveBeenCalledTimes(1);
  });

  it("sends tool result to model", async () => {
    // Arrange
    const createdTransaction = fakeTransaction();

    // Persists and returns created transaction
    mockTransactionService.createTransaction.mockResolvedValue(
      Result.succeed(createdTransaction),
    );

    // Model calls create_transaction tool,
    // then emits final text after tool result
    mockModel
      .respondWithTools([
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: {
            amount: 5,
            accountId: faker.string.uuid(),
            date: "2000-01-02",
            type: TransactionType.EXPENSE,
          },
        },
      ])
      .respond(new AIMessage("Transaction created successfully"));

    // Act
    const result = await agent.invoke({ messages }, { context: baseContext });

    // Assert
    const toolMessage = result.messages.find(
      (message) =>
        message instanceof ToolMessage &&
        message.name === CREATE_TRANSACTION_TOOL_NAME,
    );
    expect(toolMessage?.content).toBe(
      JSON.stringify({
        data: toTransactionDto(createdTransaction),
        success: true,
      }),
    );
    expect(mockTransactionService.createTransaction).toHaveBeenCalledTimes(1);
  });

  it("includes today's date in system prompt", async () => {
    // Arrange

    // Model emits final text without tool calls
    mockModel.respond(new AIMessage("OK"));

    // Act
    await agent.invoke({ messages }, { context: baseContext });

    // Assert
    expect(mockModel.calls[0]?.messages[0]?.content).toContain(
      "Today is 2000-01-02.",
    );
  });

  it("does not include voice input indicator in system prompt when isVoiceInput is false", async () => {
    // Arrange
    const context = {
      ...baseContext,
      isVoiceInput: false,
    };

    // Model emits final text without tool calls
    mockModel.respond(new AIMessage("OK"));

    // Act
    await agent.invoke({ messages }, { context });

    // Assert
    expect(mockModel.calls[0]?.messages[0]?.content).not.toContain(
      VOICE_INPUT_SUBPROMPT,
    );
  });

  it("includes voice input indicator in system prompt when isVoiceInput is true", async () => {
    // Arrange
    const context = {
      ...baseContext,
      isVoiceInput: true,
    };

    // Model emits final text without tool calls
    mockModel.respond(new AIMessage("OK"));

    // Act
    await agent.invoke({ messages }, { context });

    // Assert
    expect(mockModel.calls[0]?.messages[0]?.content).toContain(
      VOICE_INPUT_SUBPROMPT,
    );
  });

  it("does not prefix system prompt when testOnlyPromptCacheIsolationPrefix is not set", async () => {
    // Arrange

    // Model emits final text without tool calls
    mockModel.respond(new AIMessage("OK"));

    // Act
    await agent.invoke({ messages }, { context: baseContext });

    // Assert
    expect(mockModel.calls[0]?.messages[0]?.content).toMatch(/^## Role/);
  });

  it("starts system prompt with testOnlyPromptCacheIsolationPrefix", async () => {
    // Arrange
    const agentWithPrefix = createCreateTransactionAgent({
      ...deps,
      testOnlyPromptCacheIsolationPrefix: "Prefix",
    });

    // Model emits final text without tool calls
    mockModel.respond(new AIMessage("OK"));

    // Act
    await agentWithPrefix.invoke({ messages }, { context: baseContext });

    // Assert
    expect(mockModel.calls[0]?.messages[0]?.content).toMatch(
      /^Prefix\n\n## Role/,
    );
  });

  // Validation failures

  it("blocks second creation tool call within same invocation", async () => {
    // Arrange
    const createdTransaction = fakeTransaction();
    const toolCall = {
      name: CREATE_TRANSACTION_TOOL_NAME,
      args: {
        amount: 5,
        accountId: faker.string.uuid(),
        date: "2000-01-02",
        type: TransactionType.EXPENSE,
      },
    };

    // Persists and returns created transaction for first allowed call
    mockTransactionService.createTransaction.mockResolvedValue(
      Result.succeed(createdTransaction),
    );

    // Model requests two create_transaction calls in one turn
    mockModel.respondWithTools([toolCall, toolCall]);

    // Model emits final text after blocked call is reported back
    mockModel.respond(new AIMessage("Done"));

    // Act
    const result = await agent.invoke({ messages }, { context: baseContext });

    // Assert
    const toolMessages = result.messages.filter(
      (message) =>
        message instanceof ToolMessage &&
        message.name === CREATE_TRANSACTION_TOOL_NAME,
    );

    expect(toolMessages).toHaveLength(2);
    expect(toolMessages.map((message) => message.content)).toEqual(
      expect.arrayContaining([
        expect.stringContaining(createdTransaction.id), // First call succeeds and returns transaction ID
        `Tool call limit exceeded. Do not call '${CREATE_TRANSACTION_TOOL_NAME}' again.`,
      ]),
    );

    expect(mockTransactionService.createTransaction).toHaveBeenCalledTimes(1);
  });

  // Dependency failures

  it("sends tool failure to model", async () => {
    // Arrange
    const toolCall = {
      name: CREATE_TRANSACTION_TOOL_NAME,
      args: {
        accountId: faker.string.uuid(),
        amount: 5,
        date: "2000-01-02",
        type: TransactionType.EXPENSE,
      },
    };

    // Fails due to business rule violation
    mockTransactionService.createTransaction.mockResolvedValue(
      Result.fail("Account not found"),
    );

    // Model calls create_transaction tool,
    // then emits final text after tool result
    mockModel
      .respondWithTools([toolCall])
      .respond(new AIMessage("Something went wrong."));

    // Act
    const result = await agent.invoke({ messages }, { context: baseContext });

    // Assert
    const toolMessage = result.messages.find(
      (message) =>
        message instanceof ToolMessage &&
        message.name === CREATE_TRANSACTION_TOOL_NAME,
    );
    expect(toolMessage?.content).toBe(
      JSON.stringify({ error: "Account not found", success: false }),
    );
    expect(mockTransactionService.createTransaction).toHaveBeenCalledTimes(1);
  });

  it("hides internal error details when tool fails unexpectedly", async () => {
    // Arrange
    const toolCall = {
      name: CREATE_TRANSACTION_TOOL_NAME,
      args: {
        amount: 5,
        accountId: faker.string.uuid(),
        date: "2000-01-02",
        type: TransactionType.EXPENSE,
      },
    };

    // Fails due to unexpected infrastructure error
    mockTransactionService.createTransaction.mockRejectedValue(
      new Error("Database timeout"),
    );

    // Model calls create_transaction tool,
    // then emits final text after tool result
    mockModel
      .respondWithTools([toolCall])
      .respond(new AIMessage("Something went wrong."));

    // Act
    const result = await agent.invoke({ messages }, { context: baseContext });

    // Assert
    const toolMessage = result.messages.find(
      (message) =>
        message instanceof ToolMessage &&
        message.name === CREATE_TRANSACTION_TOOL_NAME,
    );
    expect(toolMessage?.content).toBe(
      `Tool '${CREATE_TRANSACTION_TOOL_NAME}' failed unexpectedly.`,
    );
    expect(mockTransactionService.createTransaction).toHaveBeenCalledTimes(1);
  });
});
