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
import { createAssistantAgent } from "./assistant-agent";
import { createSystemPrompt } from "./assistant-prompt";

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

  function createAgent(model: MockLanguageModelV4) {
    return createAssistantAgent({
      model,
      modelSettings: { maxOutputTokens: 100, timeout: { stepMs: 1000 } },
      memory: new MockMemory(),
      deps: {
        accountService: mockAccountService,
        aggregateTransactionsService: createMockAggregateTransactionsService(),
        categoryService: createMockCategoryService(),
        logger: mockLogger,
        transactionService: createMockTransactionService(),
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
