import { z } from "zod";
import { Transaction, TransactionType } from "../models/transaction";

export const transactionDtoSchema = z.object({
  id: z.string(),
  accountId: z.string(),
  categoryId: z.string().optional(),
  type: z.enum(TransactionType),
  amount: z.number(),
  currency: z.string(),
  date: z.string(),
  description: z.string().optional(),
  transferId: z.string().optional(),
  compoundTransaction: z
    .object({ id: z.string(), totalAmount: z.number() })
    .optional(),
});

export type TransactionDto = z.infer<typeof transactionDtoSchema>;

export const toTransactionDto = (transaction: Transaction): TransactionDto => ({
  id: transaction.id,
  accountId: transaction.accountId,
  categoryId: transaction.categoryId,
  type: transaction.type,
  amount: transaction.amount,
  currency: transaction.currency,
  date: transaction.date,
  description: transaction.description,
  transferId: transaction.transferId,
  compoundTransaction: transaction.compoundTransaction,
});
