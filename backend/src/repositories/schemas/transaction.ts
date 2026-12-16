import { z } from "zod";
import type { TransactionData } from "../../models/transaction";
import { TransactionType } from "../../models/transaction";
import { toDateString } from "../../types/date-string";
import { toDateTimeString } from "../../types/date-time-string";
import { toId } from "../../types/id";
import { currencySchema } from "./currency";

// Database item schema: adds createdAtSortable
export const transactionDbItemSchema = z.object({
  userId: z.uuid().transform(toId),
  id: z.uuid().transform(toId),
  accountId: z.uuid().transform(toId),
  categoryId: z.uuid().transform(toId).optional(),
  type: z.enum(TransactionType),
  amount: z.number().positive(),
  currency: currencySchema,
  date: z.iso.date().transform(toDateString),
  description: z.string().optional(),
  transferId: z.uuid().transform(toId).optional(),
  compoundTransaction: z
    .object({
      id: z.uuid().transform(toId),
      totalAmount: z.number().positive(),
    })
    .optional(),
  isArchived: z.boolean(),
  version: z.int().nonnegative(),
  createdAt: z.iso.datetime().transform(toDateTimeString),
  updatedAt: z.iso.datetime().transform(toDateTimeString),
  createdAtSortable: z.string().min(1),
}) satisfies z.ZodType<TransactionData & { createdAtSortable: string }>;

export type TransactionDbItem = z.infer<typeof transactionDbItemSchema>;
