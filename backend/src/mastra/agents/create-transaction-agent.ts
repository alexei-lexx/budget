import { Agent } from "@mastra/core/agent";
import { MastraError } from "@mastra/core/error";
import type { MastraModelConfig } from "@mastra/core/llm";
import { z } from "zod";
import {
  AgentContext,
  CREATE_TRANSACTION_TOOL_NAME,
} from "../../ports/agents/agent";
import { Logger } from "../../ports/crosscut/logger";
import { AccountService } from "../../ports/services/account-service";
import { AggregateTransactionsService } from "../../ports/services/aggregate-transactions-service";
import { CategoryService } from "../../ports/services/category-service";
import { TransactionService } from "../../ports/services/transaction-service";
import { toDateString } from "../../types/date-string";
import { isBadInputError } from "../../utils/is-bad-input-error";
import { createAggregateTransactionsTool } from "../tools/aggregate-transactions";
import { createCreateTransactionTool } from "../tools/create-transaction";
import { createGetAccountsTool } from "../tools/get-accounts";
import { createGetCategoriesTool } from "../tools/get-categories";
import { createGetTransactionsTool } from "../tools/get-transactions";
import { sumTool } from "../tools/math";
import { requestContextSchema } from "../tools/request-context";
import { createSystemPrompt } from "./create-transaction-prompt";
import { limitToolCalls } from "./limit-tool-calls";

const agentRequestContextSchema = z.toZod<AgentContext>()(
  requestContextSchema.extend({
    isVoiceInput: z.boolean(),
    today: z.iso.date().transform(toDateString),
  }),
);

export function createCreateTransactionAgent({
  model,
  modelSettings: { maxOutputTokens, temperature, timeoutMs },
  deps: {
    accountService,
    aggregateTransactionsService,
    categoryService,
    logger,
    transactionService,
  },
  testOnlyPromptCacheIsolationPrefix,
}: {
  model: MastraModelConfig;
  modelSettings: {
    maxOutputTokens: number;
    temperature?: number;
    timeoutMs: number;
  };
  deps: {
    accountService: AccountService;
    aggregateTransactionsService: AggregateTransactionsService;
    categoryService: CategoryService;
    logger: Logger;
    transactionService: TransactionService;
  };
  // Text at the very start of the system prompt.
  // For tests only: evals set a unique value
  // to isolate the provider prompt cache.
  testOnlyPromptCacheIsolationPrefix?: string;
}) {
  const createTransactionTool = createCreateTransactionTool({
    name: CREATE_TRANSACTION_TOOL_NAME,
    transactionService,
  });
  const otherTools = {
    aggregate_transactions: createAggregateTransactionsTool({
      aggregateTransactionsService,
    }),
    get_accounts: createGetAccountsTool(accountService),
    get_categories: createGetCategoriesTool({ categoryService }),
    get_transactions: createGetTransactionsTool({ transactionService }),
    sum: sumTool,
  };

  return new Agent({
    id: "create-transaction-agent",
    name: "Create Transaction Agent",
    model,
    requestContextSchema: agentRequestContextSchema,
    instructions: ({ requestContext }) => {
      const prompt = createSystemPrompt({
        today: requestContext.get("today"),
        isVoiceInput: requestContext.get("isVoiceInput"),
      });

      return testOnlyPromptCacheIsolationPrefix === undefined
        ? prompt
        : `${testOnlyPromptCacheIsolationPrefix}\n\n${prompt}`;
    },
    // A function gives each run its own call counter.
    tools: () => ({
      ...otherTools,
      // Prevents more than one created transaction in each run.
      [CREATE_TRANSACTION_TOOL_NAME]: limitToolCalls(createTransactionTool, 1),
    }),
    hooks: {
      // Exposes messages of bad input errors to the model so it can self-correct.
      // Logs everything else and throws a generic error instead,
      // so internal error details never reach the model.
      afterToolCall: ({ toolName, error }) => {
        if (!error) {
          return;
        }

        // Mastra wraps errors that tools throw.
        const cause = error instanceof MastraError ? error.cause : error;

        if (isBadInputError(cause)) {
          throw cause;
        }

        logger.error(`Error in ${toolName} tool:`, cause);

        throw new Error(`Tool '${toolName}' failed unexpectedly.`);
      },
    },
    // The settings belong to the agent, not to the model,
    // so they stay when the model picker of Mastra Studio replaces the model.
    defaultOptions: {
      // The longest path in the prompt needs about 10 steps.
      // The Mastra default of 5 stops it before it creates the transaction.
      maxSteps: 20,
      modelSettings: {
        maxOutputTokens,
        temperature,
        timeout: { stepMs: timeoutMs },
      },
      // Models of other providers ignore these options.
      providerOptions: {
        openai: {
          // Makes the reasoning readable in traces.
          reasoningSummary: "auto",
          // Prevents storage of user data at OpenAI.
          store: false,
        },
      },
    },
  });
}
