import { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { tool } from "langchain";
import { z } from "zod";
import { CREATE_TRANSACTION_AGENT_DESCRIPTION } from "../../mastra/agents/create-transaction-texts";
import { Logger } from "../../ports/crosscut/logger";
import { AccountService } from "../../ports/services/account-service";
import { AggregateTransactionsService } from "../../ports/services/aggregate-transactions-service";
import { CategoryService } from "../../ports/services/category-service";
import { TransactionService } from "../../ports/services/transaction-service";
import { createCreateTransactionAgent } from "./create-transaction-agent";
import { extractLastMessageText } from "./message-extractors";

export const createCreateTransactionSubagentTool = ({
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
}) => {
  const agent = createCreateTransactionAgent({
    model,
    accountService,
    aggregateTransactionsService,
    categoryService,
    logger,
    transactionService,
  });

  return tool(
    async ({ text }, config) => {
      const response = await agent.invoke(
        {
          messages: [
            {
              role: "user",
              content: text,
            },
          ],
        },
        {
          ...config,
          // Explicit re-assignment: the inner agent requires a non-optional `context`,
          // but ToolRunnableConfig types it as optional.
          // Spread alone loses the required-ness.
          // This line carries the loosely-typed context through
          // so TS accepts the stricter target.
          context: config.context,
        },
      );

      const answer = extractLastMessageText(response.messages)?.trim();

      return (
        answer ??
        "I was unable to process that transaction. Please try again with more details."
      );
    },
    {
      name: "create_transaction_subagent",
      description: CREATE_TRANSACTION_AGENT_DESCRIPTION,
      schema: z.object({
        text: z
          .string()
          .describe("The user's description of the transaction to create"),
      }),
    },
  );
};
