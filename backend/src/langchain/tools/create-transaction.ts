import { Result } from "effect";
import { tool } from "langchain";
import { z } from "zod";
import { toTransactionDto } from "../../agent-dtos/transaction-dto";
import { TransactionType } from "../../models/transaction";
import {
  CreateTransactionServiceInput,
  TransactionService,
} from "../../ports/services/transaction-service";
import { toDateString } from "../../types/date-string";
import { toId } from "../../types/id";
import { toolContextSchema } from "./tool-context";

const schema = z.object({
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

export type CreateTransactionInput = z.infer<typeof schema>;

export const createCreateTransactionTool = ({
  name,
  transactionService,
}: {
  name: string;
  transactionService: TransactionService;
}) => {
  return tool(
    async (input: CreateTransactionInput, config) => {
      const userId = toolContextSchema.shape.userId.parse(
        config?.context?.userId,
      );

      const serviceInput: CreateTransactionServiceInput = { ...input };
      const result = await transactionService.create(serviceInput, userId);

      return Result.map(result, toTransactionDto);
    },
    {
      name,
      description: "Create a new transaction.",
      schema,
    },
  );
};
