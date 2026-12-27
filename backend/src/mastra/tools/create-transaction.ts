import { createTool } from "@mastra/core/tools";
import { Result } from "effect";
import { z } from "zod";
import { toToolOutput, toolOutputSchema } from "../../agent-dtos/tool-output";
import {
  toTransactionDto,
  transactionDtoSchema,
} from "../../agent-dtos/transaction-dto";
import { TransactionType } from "../../models/transaction";
import { TransactionService } from "../../ports/services/transaction-service";
import { toDateString } from "../../types/date-string";
import { toId } from "../../types/id";
import { requestContextSchema } from "./request-context";

const inputSchema = z.object({
  accountId: z
    .uuid()
    .transform(toId)
    .describe("Account ID to associate the transaction with"),
  amount: z.number().positive().describe("Transaction amount"),
  categoryId: z
    .uuid()
    .transform(toId)
    .optional()
    .describe("Category ID to associate the transaction with"),
  date: z.iso
    .date()
    .transform(toDateString)
    .describe("Transaction date in YYYY-MM-DD format"),
  description: z
    .string()
    .max(500)
    .optional()
    .describe("Short transaction description"),
  type: z
    .enum([
      TransactionType.INCOME,
      TransactionType.EXPENSE,
      TransactionType.REFUND,
    ])
    .describe("Transaction type"),
});

export type CreateTransactionInput = z.infer<typeof inputSchema>;

const outputSchema = toolOutputSchema(transactionDtoSchema);

export const createCreateTransactionTool = ({
  name,
  transactionService,
}: {
  name: string;
  transactionService: TransactionService;
}) =>
  createTool({
    id: name,
    description: "Create a new transaction.",
    inputSchema,
    outputSchema,
    requestContextSchema,
    execute: async (input, { requestContext }) => {
      const result = await transactionService.create(
        input,
        requestContext.get("userId"),
      );

      return toToolOutput(Result.map(result, toTransactionDto));
    },
  });
