import { z } from "zod";
import { Transaction } from "../models/transaction";
import { Connection } from "../types/pagination";
import { toTransactionDto, transactionDtoSchema } from "./transaction-dto";

export const transactionConnectionDtoSchema = z.object({
  transactions: z.array(transactionDtoSchema),
  pageInfo: z.object({
    hasNextPage: z.boolean(),
    endCursor: z.string().optional(),
  }),
});

export type TransactionConnectionDto = z.infer<
  typeof transactionConnectionDtoSchema
>;

export const toTransactionConnectionDto = ({
  edges,
  pageInfo,
}: Connection<Transaction>): TransactionConnectionDto => ({
  transactions: edges.map((edge) => toTransactionDto(edge.node)),
  pageInfo: {
    hasNextPage: pageInfo.hasNextPage,
    endCursor: pageInfo.endCursor,
  },
});
