import { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { createAgent, dynamicSystemPromptMiddleware } from "langchain";
import { createSystemPrompt } from "../../mastra/agents/assistant-prompt";
import { AgentContext } from "../../ports/agents/agent";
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
import { agentContextSchema } from "./agent-context";
import { createCreateTransactionSubagentTool } from "./create-transaction-subagent";
import { createToolUserFacingErrorMiddleware } from "./tool-error-middleware";

export function createAssistantAgent({
  model,
  accountService,
  aggregateTransactionsService,
  categoryService,
  logger,
  transactionService,
}: {
  model: BaseChatModel;
  accountService: AccountService;
  aggregateTransactionsService: AggregateTransactionsService;
  categoryService: CategoryService;
  logger: Logger;
  transactionService: TransactionService;
}) {
  const dataTools = [
    createGetAccountsTool(accountService),
    createGetCategoriesTool({
      categoryService,
    }),
    createGetTransactionsTool({
      transactionService,
    }),
    createAggregateTransactionsTool({
      aggregateTransactionsService,
    }),
  ];

  const mathTools = [avgTool, calculateTool, sumTool];
  const writeTools = [
    createCreateAccountTool({ accountService }),
    createCreateCategoryTool({ categoryService }),
    createUpdateAccountTool({ accountService }),
    createUpdateCategoryTool({ categoryService }),
  ];
  const subagentTools = [
    createCreateTransactionSubagentTool({
      model,
      accountService,
      aggregateTransactionsService,
      categoryService,
      logger,
      transactionService,
    }),
  ];
  const tools = [...dataTools, ...mathTools, ...writeTools, ...subagentTools];

  return createAgent({
    name: "assistant-agent",
    model,
    tools,
    contextSchema: agentContextSchema,
    middleware: [
      dynamicSystemPromptMiddleware<AgentContext>((_state, runtime) =>
        createSystemPrompt({ today: runtime.context.today }),
      ),
      createToolUserFacingErrorMiddleware(logger),
    ],
  });
}
