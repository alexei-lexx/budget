import { MockMemory } from "@mastra/core/memory";
import { MockLanguageModelV4 } from "ai/test";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { Logger } from "../../ports/crosscut/logger";
import { AccountService } from "../../ports/services/account-service";
import { fakeAgentRequestContext } from "../../test-utils/agent-request-context-fakes";
import {
  fakeTextResponse,
  fakeToolCallsResponse,
} from "../../test-utils/language-model-fakes";
import { createMockLogger } from "../../test-utils/providers/logger-mocks";
import { createMockAccountService } from "../../test-utils/services/account-service-mocks";
import { createMockAggregateTransactionsService } from "../../test-utils/services/aggregate-transactions-service-mocks";
import { createMockCategoryService } from "../../test-utils/services/category-service-mocks";
import { createMockTransactionService } from "../../test-utils/services/transaction-service-mocks";
import { toDateString } from "../../types/date-string";
import { InvalidIdError, generateId } from "../../types/id";
import { createAgentDefaultOptions } from "./agent-default-options";
import { createAssistantAgent } from "./assistant-agent";
import { createSystemPrompt } from "./assistant-prompt";
import { createCreateTransactionAgent } from "./create-transaction-agent";
import {
  CREATE_TRANSACTION_AGENT_DESCRIPTION,
  createSystemPrompt as createCreateTransactionSystemPrompt,
} from "./create-transaction-texts";

// Returns tool outputs that model receives in its last call.
function getToolOutputs(model: MockLanguageModelV4) {
  return model.doGenerateCalls
    .at(-1)
    ?.prompt.flatMap((message) =>
      message.role === "tool" ? message.content : [],
    )
    .map((part) => (part.type === "tool-result" ? part.output : part));
}

describe("createAssistantAgent", () => {
  const userId = generateId();
  const today = toDateString("2000-01-02");
  const message = "list my accounts";
  const toolCall = { toolName: "get_accounts", input: { scope: "ACTIVE" } };

  let mockAccountService: Mocked<AccountService>;
  let mockLogger: Mocked<Logger>;

  function createAgent(
    assistantModel: MockLanguageModelV4,
    createTransactionModel = new MockLanguageModelV4(),
  ) {
    const modelSettings = { maxOutputTokens: 100, timeout: { stepMs: 1000 } };

    const deps = {
      accountService: mockAccountService,
      aggregateTransactionsService: createMockAggregateTransactionsService(),
      categoryService: createMockCategoryService(),
      logger: mockLogger,
      transactionService: createMockTransactionService(),
    };

    const createTransactionAgent = createCreateTransactionAgent({
      model: createTransactionModel,
      modelSettings,
      deps,
    });

    return createAssistantAgent({
      model: assistantModel,
      modelSettings,
      memory: new MockMemory(),
      deps: {
        ...deps,
        createTransactionAgent,
      },
    });
  }

  beforeEach(() => {
    mockAccountService = createMockAccountService();
    mockLogger = createMockLogger();
  });

  // Happy path

  it("passes input from model and user ID from request context to service", async () => {
    // Arrange
    // Model calls get_accounts tool, then emits final text.
    const model = new MockLanguageModelV4({
      doGenerate: [fakeToolCallsResponse([toolCall]), fakeTextResponse()],
    });
    // Returns no accounts.
    mockAccountService.findMany.mockResolvedValue(Result.succeed([]));

    // Act
    await createAgent(model).generate(message, {
      requestContext: fakeAgentRequestContext({ userId }),
    });

    // Assert
    expect(mockAccountService.findMany).toHaveBeenCalledExactlyOnceWith(
      userId,
      "ACTIVE",
    );
  });

  it("uses system prompt with date from request context", async () => {
    // Arrange
    // Model emits answer.
    const model = new MockLanguageModelV4({ doGenerate: fakeTextResponse() });

    // Act
    await createAgent(model).generate(message, {
      requestContext: fakeAgentRequestContext({ today }),
    });

    // Assert
    expect(model.doGenerateCalls[0]?.prompt[0]?.content).toBe(
      createSystemPrompt({ today }),
    );
  });

  it("creates agent with create-transaction subagent", async () => {
    // Arrange
    // Model emits answer.
    const model = new MockLanguageModelV4({ doGenerate: fakeTextResponse() });

    // Act
    await createAgent(model).generate(message, {
      requestContext: fakeAgentRequestContext(),
    });

    // Assert
    expect(model.doGenerateCalls[0]?.tools).toContainEqual(
      expect.objectContaining({
        name: "agent-create_transaction",
        description: CREATE_TRANSACTION_AGENT_DESCRIPTION,
      }),
    );
  });

  it("sends create-transaction subagent only its system prompt and prompt from model", async () => {
    // Arrange
    // Model calls subagent, then emits final text.
    const model = new MockLanguageModelV4({
      doGenerate: [
        fakeToolCallsResponse([
          {
            toolName: "agent-create_transaction",
            input: { prompt: "This prompt goes to subagent" },
          },
        ]),
        fakeTextResponse(),
      ],
    });
    // Subagent model emits final text.
    const createTransactionModel = new MockLanguageModelV4({
      doGenerate: fakeTextResponse(),
    });

    // Act
    await createAgent(model, createTransactionModel).generate(
      [
        {
          role: "user",
          content: "First user prompt that does not go to subagent",
        },
        {
          role: "assistant",
          content: "Assistant response that does not go to subagent",
        },
        {
          role: "user",
          content: "Second user prompt that does not go to subagent",
        },
      ],
      {
        memory: { resource: userId, thread: generateId() },
        requestContext: fakeAgentRequestContext({ isVoiceInput: false, today }),
      },
    );

    // Assert
    expect(createTransactionModel.doGenerateCalls[0]?.prompt).toEqual([
      expect.objectContaining({
        role: "system",
        content: createCreateTransactionSystemPrompt({
          today,
          isVoiceInput: false,
        }),
      }),
      expect.objectContaining({
        role: "user",
        content: [
          expect.objectContaining({
            type: "text",
            text: "This prompt goes to subagent",
          }),
        ],
      }),
    ]);
  });

  it("runs create-transaction subagent with its own step limit, not one from model", async () => {
    // Arrange
    const stepLimitFromModel = 3;
    const { maxSteps: subagentStepLimit } = createAgentDefaultOptions({});
    // Model requests subagent with low step limit, then emits final text.
    const model = new MockLanguageModelV4({
      doGenerate: [
        fakeToolCallsResponse([
          {
            toolName: "agent-create_transaction",
            input: { prompt: "coffee 5 EUR", maxSteps: stepLimitFromModel },
          },
        ]),
        fakeTextResponse(),
      ],
    });
    // Subagent model never emits final text and always requests tool call,
    // so only step limit stops subagent.
    const createTransactionModel = new MockLanguageModelV4({
      doGenerate: async () => fakeToolCallsResponse([toolCall]),
    });
    // Returns no accounts.
    mockAccountService.findMany.mockResolvedValue(Result.succeed([]));

    // Act
    await createAgent(model, createTransactionModel).generate(message, {
      requestContext: fakeAgentRequestContext(),
    });

    // Assert
    expect(createTransactionModel.doGenerateCalls).toHaveLength(
      subagentStepLimit,
    );
  });

  // Dependency failures

  it("propagates service failure to model", async () => {
    // Arrange
    // Model calls get_accounts tool, then emits final text.
    const model = new MockLanguageModelV4({
      doGenerate: [fakeToolCallsResponse([toolCall]), fakeTextResponse()],
    });
    // Service returns failure.
    mockAccountService.findMany.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    // Act
    await createAgent(model).generate(message, {
      requestContext: fakeAgentRequestContext(),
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
    // Model calls get_accounts tool, then emits final text.
    const model = new MockLanguageModelV4({
      doGenerate: [fakeToolCallsResponse([toolCall]), fakeTextResponse()],
    });
    // Service throws bad input error.
    mockAccountService.findMany.mockRejectedValue(error);

    // Act
    await createAgent(model).generate(message, {
      requestContext: fakeAgentRequestContext(),
    });

    // Assert
    expect(getToolOutputs(model)).toEqual([
      { type: "error-text", value: error.message },
    ]);
    expect(mockLogger.error).not.toHaveBeenCalled();
  });

  it("fails with generic message to model when service throws internal error", async () => {
    // Arrange
    // Model calls get_accounts tool, then emits final text.
    const model = new MockLanguageModelV4({
      doGenerate: [fakeToolCallsResponse([toolCall]), fakeTextResponse()],
    });
    // Service throws internal error.
    mockAccountService.findMany.mockRejectedValue(
      new Error("Something went wrong"),
    );

    // Act
    await createAgent(model).generate(message, {
      requestContext: fakeAgentRequestContext(),
    });

    // Assert
    expect(getToolOutputs(model)).toEqual([
      {
        type: "error-text",
        value: "Tool 'get_accounts' failed unexpectedly.",
      },
    ]);
  });

  it("logs original error when service throws internal error", async () => {
    // Arrange
    const error = new Error("Something went wrong");
    // Model calls get_accounts tool, then emits final text.
    const model = new MockLanguageModelV4({
      doGenerate: [fakeToolCallsResponse([toolCall]), fakeTextResponse()],
    });
    // Service throws internal error.
    mockAccountService.findMany.mockRejectedValue(error);

    // Act
    await createAgent(model).generate(message, {
      requestContext: fakeAgentRequestContext(),
    });

    // Assert
    expect(mockLogger.error).toHaveBeenCalledExactlyOnceWith(
      "Error in get_accounts tool:",
      error,
    );
  });
});
