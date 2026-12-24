import { Result } from "effect";
import {
  NonTransferTransactionType,
  Transaction,
  TransactionPattern,
  TransactionPatternType,
  TransactionType,
} from "../../models/transaction";
import { DateString } from "../../types/date-string";
import { Id } from "../../types/id";
import { Connection, PaginationInput } from "../../types/pagination";

/**
 * Service layer filters for transaction queries
 */
export interface TransactionFilter {
  accountIds?: Id[];
  categoryIds?: Id[];
  includeUncategorized?: true;
  dateAfter?: DateString;
  dateBefore?: DateString;
  types?: TransactionType[];
}

/**
 * Service layer input for creating transactions
 */
export interface CreateTransactionServiceInput {
  accountId: Id;
  amount: number;
  categoryId?: Id;
  date: DateString;
  description?: string;
  type: NonTransferTransactionType; // INCOME, EXPENSE, or REFUND
}

/**
 * Service layer input for creating a compound transaction
 */
export interface CreateCompoundTransactionServiceInput {
  type: NonTransferTransactionType;
  accountId: Id;
  date: DateString;
  expectedTotal: number;
  legs: {
    amount: number;
    categoryId?: Id;
    description?: string;
  }[];
}

/**
 * Service layer input for updating transactions
 */
export type UpdateTransactionServiceInput = Partial<
  Omit<CreateTransactionServiceInput, "categoryId" | "description">
> & {
  categoryId?: Id | null; // Allow null to remove category association
  description?: string | null; // Allow null to clear description
};

export interface EnrichedTransactionPattern extends TransactionPattern {
  accountName: string;
  categoryName: string;
}

export interface TransactionService {
  getById(params: {
    id: Id;
    userId: Id;
  }): Promise<Result.Result<Transaction, string>>;
  findManyPaginated(params: {
    userId: Id;
    pagination?: PaginationInput;
    filters?: TransactionFilter;
  }): Promise<Result.Result<Connection<Transaction>, string>>;
  count(
    userId: Id,
    filters?: TransactionFilter,
  ): Promise<Result.Result<number, string>>;
  computePatterns(params: {
    userId: Id;
    type: TransactionPatternType;
    limit?: number | null;
    sampleSize?: number;
  }): Promise<Result.Result<EnrichedTransactionPattern[], string>>;
  searchDescriptions(params: {
    userId: Id;
    searchText: string;
    limit?: number | null;
    sampleSize?: number;
  }): Promise<Result.Result<string[], string>>;
  create(
    input: CreateTransactionServiceInput,
    userId: Id,
  ): Promise<Result.Result<Transaction, string>>;
  createCompound(
    input: CreateCompoundTransactionServiceInput,
    userId: Id,
  ): Promise<Result.Result<Transaction[], string>>;

  update(params: {
    id: Id;
    userId: Id;
    input: UpdateTransactionServiceInput;
  }): Promise<Result.Result<Transaction, string>>;
  delete(params: {
    id: Id;
    userId: Id;
  }): Promise<Result.Result<Transaction, string>>;
}
