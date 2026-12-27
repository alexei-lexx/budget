import { Mastra } from "@mastra/core";
import { createAggregateTransactionsTool } from "../mastra/tools/aggregate-transactions";
import { createCreateTransactionTool } from "../mastra/tools/create-transaction";
import { createGetAccountsTool } from "../mastra/tools/get-accounts";
import { createGetCategoriesTool } from "../mastra/tools/get-categories";
import { createGetTransactionsTool } from "../mastra/tools/get-transactions";
import { sumTool } from "../mastra/tools/math";
import { CREATE_TRANSACTION_TOOL_NAME } from "../ports/agents/agent";
import { createSingleton } from "../utils/dependency-injection";
import {
  resolveAccountService,
  resolveAggregateTransactionsService,
  resolveCategoryService,
  resolveTransactionService,
} from "./services";

export const resolveMastra = createSingleton(
  () =>
    new Mastra({
      tools: {
        aggregate_transactions: createAggregateTransactionsTool({
          aggregateTransactionsService: resolveAggregateTransactionsService(),
        }),
        [CREATE_TRANSACTION_TOOL_NAME]: createCreateTransactionTool({
          name: CREATE_TRANSACTION_TOOL_NAME,
          transactionService: resolveTransactionService(),
        }),
        get_accounts: createGetAccountsTool(resolveAccountService()),
        get_categories: createGetCategoriesTool({
          categoryService: resolveCategoryService(),
        }),
        get_transactions: createGetTransactionsTool({
          transactionService: resolveTransactionService(),
        }),
        sum: sumTool,
      },
    }),
);
