import { Result } from "effect";
import { z } from "zod";
import {
  TransactionDto,
  toTransactionDto,
} from "../../agent-dtos/transaction-dto";
import {
  NonTransferTransactionType,
  TransactionType,
} from "../../models/transaction";
import {
  TransactionService,
  UpdateTransactionServiceInput,
} from "../../ports/services/transaction-service";
import { toDateString } from "../../types/date-string";
import { Id, toId } from "../../types/id";
import { buildGuideTokensField, verifyGuideTokens } from "./guides";
import { Tool } from "./tool";

const requiredGuides = ["basics"] as const;

export async function updateTransaction(
  {
    id,
    accountId,
    amount,
    categoryId,
    date,
    description,
    type,
    guideTokens,
  }: {
    id: Id;
    accountId?: Id;
    amount?: number;
    categoryId?: Id | null;
    date?: string;
    description?: string | null;
    type?: NonTransferTransactionType;
    guideTokens: string[];
  },
  {
    transactionService,
    userId,
  }: {
    transactionService: TransactionService;
    userId: Id;
  },
): Promise<Result.Result<TransactionDto, string>> {
  const verification = verifyGuideTokens({
    guideTokens,
    requiredGuides,
  });
  if (Result.isFailure(verification)) return Result.fail(verification.failure);

  const input: UpdateTransactionServiceInput = {
    ...(accountId !== undefined && { accountId }),
    ...(amount !== undefined && { amount }),
    ...(categoryId !== undefined && { categoryId }),
    ...(date !== undefined && { date: toDateString(date) }),
    ...(description !== undefined && { description }),
    ...(type !== undefined && { type }),
  };

  const result = await transactionService.update({ id, userId, input });

  return Result.map(result, toTransactionDto);
}

const inputSchema = z.object({
  id: z.uuid().transform(toId).describe("Transaction ID to update"),
  accountId: z
    .uuid()
    .transform(toId)
    .optional()
    .describe("New account ID to associate the transaction with"),
  amount: z.number().positive().optional().describe("New transaction amount"),
  categoryId: z
    .uuid()
    .transform(toId)
    .nullable()
    .optional()
    .describe(
      "New category ID to associate the transaction with. Pass null to remove the current category.",
    ),
  date: z.iso
    .date()
    .optional()
    .describe("New transaction date in YYYY-MM-DD format"),
  description: z
    .string()
    .max(500)
    .nullable()
    .optional()
    .describe(
      "New short transaction description. Pass null to clear the current description.",
    ),
  type: z
    .enum([
      TransactionType.INCOME,
      TransactionType.EXPENSE,
      TransactionType.REFUND,
    ])
    .optional()
    .describe("New transaction type"),
  guideTokens: buildGuideTokensField(requiredGuides),
});

const description = `
Update an existing transaction.

- Only the supplied fields are changed
- Pass null for categoryId or description to clear them; omit them to leave unchanged
- Only ${TransactionType.INCOME}, ${TransactionType.EXPENSE}, and ${TransactionType.REFUND} can be set here
- Transfers cannot be created, updated or converted to through this tool
`.trim();

export function createUpdateTransactionTool(deps: {
  transactionService: TransactionService;
  userId: Id;
}): Tool<{
  id: Id;
  accountId?: Id;
  amount?: number;
  categoryId?: Id | null;
  date?: string;
  description?: string | null;
  type?: NonTransferTransactionType;
  guideTokens: string[];
}> {
  return {
    name: "update_transaction",
    description,
    inputSchema,
    run: (input) => updateTransaction(input, deps),
  };
}
