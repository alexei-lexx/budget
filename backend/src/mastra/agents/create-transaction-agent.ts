import {
  Agent,
  type AgentExecutionOptions,
  type ToolsInput,
} from "@mastra/core/agent";
import type { MastraModelConfig } from "@mastra/core/llm";
import type { z } from "zod";
import { CREATE_TRANSACTION_TOOL_NAME } from "../../ports/agents/agent";
import { Logger } from "../../ports/crosscut/logger";
import { AccountService } from "../../ports/services/account-service";
import { AggregateTransactionsService } from "../../ports/services/aggregate-transactions-service";
import { CategoryService } from "../../ports/services/category-service";
import { TransactionService } from "../../ports/services/transaction-service";
import { createAggregateTransactionsTool } from "../tools/aggregate-transactions";
import { createCreateTransactionTool } from "../tools/create-transaction";
import { createGetAccountsTool } from "../tools/get-accounts";
import { createGetCategoriesTool } from "../tools/get-categories";
import { createGetTransactionsTool } from "../tools/get-transactions";
import { sumTool } from "../tools/math";
import { createAgentDefaultOptions } from "./agent-default-options";
import { agentRequestContextSchema } from "./agent-request-context";
import {
  CREATE_TRANSACTION_AGENT_DESCRIPTION,
  createSystemPrompt,
} from "./create-transaction-texts";
import { limitToolCalls } from "./limit-tool-calls";
import { createToolErrorHook } from "./tool-error-hook";

export const CREATE_TRANSACTION_AGENT_ID = "create-transaction-agent";

export function createCreateTransactionAgent({
  model,
  modelSettings,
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
  modelSettings: AgentExecutionOptions["modelSettings"];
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

  // Without explicit types, the type check of this call takes over 10 seconds.
  return new Agent<
    string,
    ToolsInput,
    undefined,
    z.input<typeof agentRequestContextSchema>
  >({
    id: CREATE_TRANSACTION_AGENT_ID,
    name: "Create Transaction Agent",
    description: CREATE_TRANSACTION_AGENT_DESCRIPTION,
    model,
    // Mastra 1.91 makes optional tool fields required for OpenAI models.
    // TODO: Remove this option after the update to Mastra 1.92.
    toolSchemaCompat: false,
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
    defaultOptions: createAgentDefaultOptions(modelSettings),
    hooks: { afterToolCall: createToolErrorHook(logger) },
  });
}
