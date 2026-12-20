import { Transaction } from "../models/transaction";
import { Connection } from "../types/pagination";
import { TransactionDto, toTransactionDto } from "./transaction-dto";

export interface TransactionConnectionDto {
  transactions: TransactionDto[];
  pageInfo: { hasNextPage: boolean; endCursor?: string };
}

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
