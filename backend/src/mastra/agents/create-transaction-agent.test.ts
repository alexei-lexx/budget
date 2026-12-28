import { RequestContext } from "@mastra/core/request-context";
import { MockLanguageModelV4 } from "ai/test";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import {
  AgentContext,
  CREATE_TRANSACTION_TOOL_NAME,
} from "../../ports/agents/agent";
import { Logger } from "../../ports/crosscut/logger";
import { TransactionService } from "../../ports/services/transaction-service";
import {
  fakeTextResponse,
  fakeToolCallsResponse,
} from "../../test-utils/language-model-fakes";
import { fakeTransaction } from "../../test-utils/models/transaction-fakes";
import { createMockLogger } from "../../test-utils/providers/logger-mocks";
import { createMockAccountService } from "../../test-utils/services/account-service-mocks";
import { createMockAggregateTransactionsService } from "../../test-utils/services/aggregate-transactions-service-mocks";
import { createMockCategoryService } from "../../test-utils/services/category-service-mocks";
import { createMockTransactionService } from "../../test-utils/services/transaction-service-mocks";
import { toDateString } from "../../types/date-string";
import { InvalidIdError, generateId } from "../../types/id";
import { createCreateTransactionAgent } from "./create-transaction-agent";
import { createSystemPrompt } from "./create-transaction-prompt";

function getSystemPrompt(model: MockLanguageModelV4) {
  return model.doGenerateCalls[0]?.prompt[0]?.content;
}

// Returns tool outputs that model receives in its last call.
function getToolOutputs(model: MockLanguageModelV4) {
  return model.doGenerateCalls
    .at(-1)
    ?.prompt.flatMap((message) =>
      message.role === "tool" ? message.content : [],
    )
    .map((part) => (part.type === "tool-result" ? part.output : part));
}

describe("createCreateTransactionAgent", () => {
  const userId = generateId();
  const today = toDateString("2000-01-02");
  const message = "coffee $5";

  const toolCall = {
    toolName: CREATE_TRANSACTION_TOOL_NAME,
    input: {
      accountId: generateId(),
      amount: 5,
      date: "2000-01-02",
      type: "EXPENSE",
    },
  };

  let mockLogger: Mocked<Logger>;
  let mockTransactionService: Mocked<TransactionService>;

  function createAgent(
    model: MockLanguageModelV4,
    testOnlyPromptCacheIsolationPrefix?: string,
  ) {
    return createCreateTransactionAgent({
      model,
      modelSettings: { maxOutputTokens: 100, timeoutMs: 1000 },
      deps: {
        accountService: createMockAccountService(),
        aggregateTransactionsService: createMockAggregateTransactionsService(),
        categoryService: createMockCategoryService(),
        logger: mockLogger,
        transactionService: mockTransactionService,
      },
      testOnlyPromptCacheIsolationPrefix,
    });
  }

  function createRequestContext({ isVoiceInput = false } = {}) {
    return new RequestContext<AgentContext>([
      ["isVoiceInput", isVoiceInput],
      ["today", today],
      ["userId", userId],
    ]);
  }

  beforeEach(() => {
    mockLogger = createMockLogger();
    mockTransactionService = createMockTransactionService();
  });

  // Happy path

  it("passes input from model and user ID from request context to service", async () => {
    // Arrange
    // Model calls create_transaction tool, then emits final text.
    const model = new MockLanguageModelV4({
      doGenerate: [fakeToolCallsResponse([toolCall]), fakeTextResponse()],
    });
    // Creates transaction.
    mockTransactionService.create.mockResolvedValue(
      Result.succeed(fakeTransaction()),
    );

    // Act
    await createAgent(model).generate(message, {
      requestContext: createRequestContext(),
    });

    // Assert
    expect(mockTransactionService.create).toHaveBeenCalledExactlyOnceWith(
      toolCall.input,
      userId,
    );
  });

  it("uses system prompt with voice input rules when isVoiceInput is true", async () => {
    // Arrange
    // Model emits final text without tool calls.
    const model = new MockLanguageModelV4({ doGenerate: fakeTextResponse() });

    // Act
    await createAgent(model).generate(message, {
      requestContext: createRequestContext({ isVoiceInput: true }),
    });

    // Assert
    expect(getSystemPrompt(model)).toBe(
      createSystemPrompt({ today, isVoiceInput: true }),
    );
  });

  it("uses system prompt without voice input rules when isVoiceInput is false", async () => {
    // Arrange
    // Model emits final text without tool calls.
    const model = new MockLanguageModelV4({ doGenerate: fakeTextResponse() });

    // Act
    await createAgent(model).generate(message, {
      requestContext: createRequestContext({ isVoiceInput: false }),
    });

    // Assert
    expect(getSystemPrompt(model)).toBe(
      createSystemPrompt({ today, isVoiceInput: false }),
    );
  });

  it("starts system prompt with testOnlyPromptCacheIsolationPrefix", async () => {
    // Arrange
    // Model emits final text without tool calls.
    const model = new MockLanguageModelV4({ doGenerate: fakeTextResponse() });

    // Act
    await createAgent(model, "Prefix").generate(message, {
      requestContext: createRequestContext(),
    });

    // Assert
    expect(getSystemPrompt(model)).toBe(
      `Prefix\n\n${createSystemPrompt({ today, isVoiceInput: false })}`,
    );
  });

  it("creates one transaction in each of two runs", async () => {
    // Arrange
    // Model calls create_transaction tool, then emits final text, in both runs.
    const model = new MockLanguageModelV4({
      doGenerate: [
        fakeToolCallsResponse([toolCall]),
        fakeTextResponse(),
        fakeToolCallsResponse([toolCall]),
        fakeTextResponse(),
      ],
    });
    const agent = createAgent(model);
    // Creates transactions.
    mockTransactionService.create.mockResolvedValue(
      Result.succeed(fakeTransaction()),
    );

    // Act
    await agent.generate(message, { requestContext: createRequestContext() });
    await agent.generate(message, { requestContext: createRequestContext() });

    // Assert
    expect(mockTransactionService.create).toHaveBeenCalledTimes(2);
  });

  // Validation failures

  it("fails for second of two parallel create_transaction calls in one run", async () => {
    // Arrange
    // Model calls create_transaction tool twice in one step,
    // then emits final text.
    const model = new MockLanguageModelV4({
      doGenerate: [
        fakeToolCallsResponse([toolCall, toolCall]),
        fakeTextResponse(),
      ],
    });
    // Creates transaction.
    mockTransactionService.create.mockResolvedValue(
      Result.succeed(fakeTransaction()),
    );

    // Act
    await createAgent(model).generate(message, {
      requestContext: createRequestContext(),
    });

    // Assert
    expect(getToolOutputs(model)).toEqual([
      { type: "json", value: expect.objectContaining({ success: true }) },
      {
        type: "json",
        value: {
          error: `Tool call limit exceeded. Do not call '${CREATE_TRANSACTION_TOOL_NAME}' again.`,
          success: false,
        },
      },
    ]);
    expect(mockTransactionService.create).toHaveBeenCalledTimes(1);
  });

  // Dependency failures

  it("propagates service failure to model", async () => {
    // Arrange
    // Model calls create_transaction tool, then emits final text.
    const model = new MockLanguageModelV4({
      doGenerate: [fakeToolCallsResponse([toolCall]), fakeTextResponse()],
    });
    // Service returns failure.
    mockTransactionService.create.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    // Act
    await createAgent(model).generate(message, {
      requestContext: createRequestContext(),
    });

    // Assert
    expect(getToolOutputs(model)).toEqual([
      {
        type: "json",
        value: { error: "Something went wrong", success: false },
      },
    ]);
  });

  it("propagates message to model when service throws bad input error", async () => {
    // Arrange
    const error = new InvalidIdError();
    // Model calls create_transaction tool, then emits final text.
    const model = new MockLanguageModelV4({
      doGenerate: [fakeToolCallsResponse([toolCall]), fakeTextResponse()],
    });
    // Service throws bad input error.
    mockTransactionService.create.mockRejectedValue(error);

    // Act
    await createAgent(model).generate(message, {
      requestContext: createRequestContext(),
    });

    // Assert
    expect(getToolOutputs(model)).toEqual([
      { type: "error-text", value: error.message },
    ]);
    expect(mockLogger.error).not.toHaveBeenCalled();
  });

  it("fails with generic message to model when service throws internal error", async () => {
    // Arrange
    // Model calls create_transaction tool, then emits final text.
    const model = new MockLanguageModelV4({
      doGenerate: [fakeToolCallsResponse([toolCall]), fakeTextResponse()],
    });
    // Service throws internal error.
    mockTransactionService.create.mockRejectedValue(
      new Error("Something went wrong"),
    );

    // Act
    await createAgent(model).generate(message, {
      requestContext: createRequestContext(),
    });

    // Assert
    expect(getToolOutputs(model)).toEqual([
      {
        type: "error-text",
        value: `Tool '${CREATE_TRANSACTION_TOOL_NAME}' failed unexpectedly.`,
      },
    ]);
  });

  it("logs original error when service throws internal error", async () => {
    // Arrange
    const error = new Error("Something went wrong");
    // Model calls create_transaction tool, then emits final text.
    const model = new MockLanguageModelV4({
      doGenerate: [fakeToolCallsResponse([toolCall]), fakeTextResponse()],
    });
    // Service throws internal error.
    mockTransactionService.create.mockRejectedValue(error);

    // Act
    await createAgent(model).generate(message, {
      requestContext: createRequestContext(),
    });

    // Assert
    expect(mockLogger.error).toHaveBeenCalledExactlyOnceWith(
      `Error in ${CREATE_TRANSACTION_TOOL_NAME} tool:`,
      error,
    );
  });
});
