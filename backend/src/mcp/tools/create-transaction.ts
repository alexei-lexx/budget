import { Result } from "effect";
import { z } from "zod";
import {
  TransactionDto,
  toTransactionDto,
} from "../../langchain/tools/transaction-dto";
import { TransactionType } from "../../models/transaction";
import {
  CreateTransactionServiceInput,
  TransactionService,
} from "../../services/transaction-service";
import { toDateString } from "../../types/date-string";
import { buildGuideTokensField, verifyGuideTokens } from "./guides";
import { Tool } from "./tool";

const requiredGuides = ["basics", "create-transaction"] as const;

export async function createTransaction(
  {
    guideTokens,
    ...input
  }: CreateTransactionServiceInput & { guideTokens: string[] },
  {
    transactionService,
    userId,
  }: {
    transactionService: TransactionService;
    userId: string;
  },
): Promise<Result.Result<TransactionDto, string>> {
  const verification = verifyGuideTokens({
    guideTokens,
    requiredGuides,
  });
  if (Result.isFailure(verification)) return Result.fail(verification.failure);

  const result = await transactionService.createTransaction(input, userId);

  return Result.map(result, toTransactionDto);
}

const inputSchema = z.object({
  accountId: z.uuid().describe("Account ID to associate the transaction with"),
  amount: z.number().positive().describe("Transaction amount"),
  categoryId: z
    .uuid()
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
  guideTokens: buildGuideTokensField(requiredGuides),
});

const description = `
Create a new transaction.

- Currency is inherited from the account, not specified separately
- Only ${TransactionType.INCOME}, ${TransactionType.EXPENSE}, and ${TransactionType.REFUND} can be created here
- Transfers are not supported by this tool
`.trim();

export function createCreateTransactionTool(deps: {
  transactionService: TransactionService;
  userId: string;
}): Tool<CreateTransactionServiceInput & { guideTokens: string[] }> {
  return {
    name: "create_transaction",
    description,
    inputSchema,
    run: (input) => createTransaction(input, deps),
  };
}
