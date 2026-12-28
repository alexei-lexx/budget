import { BaseChatModel } from "@langchain/core/language_models/chat_models";
import {
  createAgent,
  dynamicSystemPromptMiddleware,
  toolCallLimitMiddleware,
} from "langchain";
import { createSystemPrompt } from "../../mastra/agents/create-transaction-prompt";
import {
  AgentContext,
  CREATE_TRANSACTION_TOOL_NAME,
} from "../../ports/agents/agent";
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
import { withModelOutput } from "../tools/with-model-output";
import { agentContextSchema } from "./agent-context";
import { createToolUserFacingErrorMiddleware } from "./tool-error-middleware";

export function createCreateTransactionAgent({
  model,
  accountService,
  aggregateTransactionsService,
  categoryService,
  logger,
  transactionService,
  testOnlyPromptCacheIsolationPrefix,
}: {
  model: BaseChatModel;
  accountService: AccountService;
  aggregateTransactionsService: AggregateTransactionsService;
  categoryService: CategoryService;
  logger: Logger;
  transactionService: TransactionService;
  // Text at the very start of the system prompt.
  // For tests only: evals set a unique value
  // to isolate the provider prompt cache.
  testOnlyPromptCacheIsolationPrefix?: string;
}) {
  const tools = [
    createGetAccountsTool(accountService),
    createGetCategoriesTool({ categoryService }),
    createGetTransactionsTool({ transactionService }),
    createAggregateTransactionsTool({ aggregateTransactionsService }),
    createCreateTransactionTool({
      name: CREATE_TRANSACTION_TOOL_NAME,
      transactionService,
    }),
    sumTool,
  ];

  return createAgent({
    name: "create-transaction-agent",
    model,
    tools: tools.map(withModelOutput),
    contextSchema: agentContextSchema,
    middleware: [
      dynamicSystemPromptMiddleware<AgentContext>((_state, runtime) => {
        const { today, isVoiceInput } = runtime.context;
        const prompt = createSystemPrompt({ today, isVoiceInput });
        return testOnlyPromptCacheIsolationPrefix === undefined
          ? prompt
          : `${testOnlyPromptCacheIsolationPrefix}\n\n${prompt}`;
      }),
      // Prevent creating more than one transaction per invocation
      toolCallLimitMiddleware({
        toolName: CREATE_TRANSACTION_TOOL_NAME,
        runLimit: 1,
      }),
      createToolUserFacingErrorMiddleware(logger),
    ],
  });
}
