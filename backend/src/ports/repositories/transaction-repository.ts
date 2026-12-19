import {
  Transaction,
  TransactionPattern,
  TransactionPatternType,
  TransactionType,
} from "../../models/transaction";
import { DateString } from "../../types/date-string";
import { Id } from "../../types/id";
import { Connection, Edge, PaginationInput } from "../../types/pagination";

export interface TransactionFilterInput {
  accountIds?: Id[];
  categoryIds?: Id[];
  includeUncategorized?: true;
  currencies?: string[];
  dateAfter?: DateString;
  dateBefore?: DateString;
  types?: TransactionType[];
}

// Transaction-specific pagination types using generic pagination interfaces
export type TransactionEdge = Edge<Transaction>;
export type TransactionConnection = Connection<Transaction>;

export interface TransactionRepository {
  findOneById(selector: { id: Id; userId: Id }): Promise<Transaction | null>;
  findManyByUserId(
    userId: Id,
    filters?: TransactionFilterInput,
  ): Promise<Transaction[]>;
  findManyByUserIdPaginated(params: {
    userId: Id;
    pagination?: PaginationInput;
    filters?: TransactionFilterInput;
  }): Promise<TransactionConnection>;
  findManyByAccountId(selector: {
    accountId: Id;
    userId: Id;
  }): Promise<Transaction[]>;
  findManyByTransferId(selector: {
    transferId: Id;
    userId: Id;
  }): Promise<Transaction[]>;
  findManyByDescription(selector: {
    userId: Id;
    searchText: string;
    limit: number;
  }): Promise<Transaction[]>;
  countByUserId(userId: Id, filters?: TransactionFilterInput): Promise<number>;
  create(transaction: Readonly<Transaction>): Promise<void>;
  update(transaction: Readonly<Transaction>): Promise<Transaction>;
  hasTransactionsForAccount(selector: {
    accountId: Id;
    userId: Id;
  }): Promise<boolean>;
  hasTransactionsForCategory(selector: {
    categoryId: Id;
    userId: Id;
  }): Promise<boolean>;
  detectPatterns(options: {
    userId: Id;
    type: TransactionPatternType;
    limit: number;
    sampleSize: number;
  }): Promise<TransactionPattern[]>;
}
