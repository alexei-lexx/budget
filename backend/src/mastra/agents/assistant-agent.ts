import {
  Agent,
  type AgentExecutionOptions,
  type ToolsInput,
} from "@mastra/core/agent";
import type { MastraModelConfig } from "@mastra/core/llm";
import type { MastraMemory } from "@mastra/core/memory";
import type { z } from "zod";
import { Logger } from "../../ports/crosscut/logger";
import { AccountService } from "../../ports/services/account-service";
import { AggregateTransactionsService } from "../../ports/services/aggregate-transactions-service";
import { CategoryService } from "../../ports/services/category-service";
import { TransactionService } from "../../ports/services/transaction-service";
import { createAggregateTransactionsTool } from "../tools/aggregate-transactions";
import { createCreateAccountTool } from "../tools/create-account";
import { createCreateCategoryTool } from "../tools/create-category";
import { createGetAccountsTool } from "../tools/get-accounts";
import { createGetCategoriesTool } from "../tools/get-categories";
import { createGetTransactionsTool } from "../tools/get-transactions";
import { avgTool, calculateTool, sumTool } from "../tools/math";
import { createUpdateAccountTool } from "../tools/update-account";
import { createUpdateCategoryTool } from "../tools/update-category";
import { createAgentDefaultOptions } from "./agent-default-options";
import { agentRequestContextSchema } from "./agent-request-context";
import { createSystemPrompt } from "./assistant-prompt";
import { createToolErrorHook } from "./tool-error-hook";

export function createAssistantAgent({
  model,
  modelSettings,
  memory,
  deps: {
    accountService,
    aggregateTransactionsService,
    categoryService,
    createTransactionAgent,
    logger,
    transactionService,
  },
}: {
  model: MastraModelConfig;
  modelSettings: AgentExecutionOptions["modelSettings"];
  memory: MastraMemory;
  deps: {
    accountService: AccountService;
    aggregateTransactionsService: AggregateTransactionsService;
    categoryService: CategoryService;
    createTransactionAgent: Agent;
    logger: Logger;
    transactionService: TransactionService;
  };
}) {
  // Without explicit types, the type check of this call takes over 10 seconds.
  return new Agent<
    string,
    ToolsInput,
    undefined,
    z.input<typeof agentRequestContextSchema>
  >({
    id: "assistant-agent",
    name: "Assistant Agent",
    model,
    // Mastra 1.91 makes optional tool fields required for OpenAI models.
    // TODO: Remove this option after the update to Mastra 1.92.
    toolSchemaCompat: false,
    memory,
    requestContextSchema: agentRequestContextSchema,
    instructions: ({ requestContext }) =>
      createSystemPrompt({ today: requestContext.get("today") }),
    tools: {
      aggregate_transactions: createAggregateTransactionsTool({
        aggregateTransactionsService,
      }),
      avg: avgTool,
      calculate: calculateTool,
      create_account: createCreateAccountTool({ accountService }),
      create_category: createCreateCategoryTool({ categoryService }),
      get_accounts: createGetAccountsTool(accountService),
      get_categories: createGetCategoriesTool({ categoryService }),
      get_transactions: createGetTransactionsTool({ transactionService }),
      sum: sumTool,
      update_account: createUpdateAccountTool({ accountService }),
      update_category: createUpdateCategoryTool({ categoryService }),
    },
    agents: { create_transaction: createTransactionAgent },
    hooks: { afterToolCall: createToolErrorHook(logger) },
    defaultOptions: {
      ...createAgentDefaultOptions(modelSettings),
      delegation: {
        // By default, Mastra also sends the chat to the subagent.
        // Here, the subagent gets only the prompt from the model.
        messageFilter: () => [],
        // Replaces the step limit from the model.
        // A low limit stops the subagent before it creates the transaction.
        onDelegationStart: async () => {
          const { maxSteps } = await createTransactionAgent.getDefaultOptions();

          return { modifiedMaxSteps: maxSteps };
        },
      },
    },
  });
}
