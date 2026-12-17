import { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { tool } from "langchain";
import { z } from "zod";
import { Logger } from "../../ports/providers/logger";
import { TransactionRepository } from "../../ports/repositories/transaction-repository";
import { AccountService } from "../../ports/services/account-service";
import { AggregateTransactionsService } from "../../ports/services/aggregate-transactions-service";
import { CategoryService } from "../../ports/services/category-service";
import { TransactionService } from "../../ports/services/transaction-service";
import { createCreateTransactionAgent } from "../agents/create-transaction-agent";
import { extractLastMessageText } from "../utils";

const description = `
Create a transaction from a natural-language description of a financial event
(e.g. 'bought coffee 5 EUR', 'paid rent 800', 'received salary', '10 USD on meat and milk').
Every transaction field (type, amount, account, currency, category, date, and description)
is resolved internally from the user's text, history, and sensible defaults.
Do NOT ask the user to supply these fields.
Forward the user's request in its original language.
Do NOT translate, transliterate, romanize, or rephrase it.
`.trim();

export const createCreateTransactionSubagentTool = ({
  model,
  accountService,
  aggregateTransactionsService,
  categoryService,
  logger,
  transactionRepository,
  transactionService,
}: {
  model: BaseChatModel;
  accountService: AccountService;
  aggregateTransactionsService: AggregateTransactionsService;
  categoryService: CategoryService;
  logger: Logger;
  transactionRepository: TransactionRepository;
  transactionService: TransactionService;
}) => {
  const agent = createCreateTransactionAgent({
    model,
    accountService,
    aggregateTransactionsService,
    categoryService,
    logger,
    transactionRepository,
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
      description,
      schema: z.object({
        text: z
          .string()
          .describe("The user's description of the transaction to create"),
      }),
    },
  );
};
