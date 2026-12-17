import { Result } from "effect";
import { Transaction } from "../../models/transaction";
import { DateString } from "../../types/date-string";
import { Id } from "../../types/id";

/**
 * Input type for creating transfers between accounts
 */
export interface CreateTransferServiceInput {
  fromAccountId: Id;
  toAccountId: Id;
  amount: number;
  date: DateString;
  description?: string | null;
}

/**
 * Input type for updating transfers between accounts
 */
export interface UpdateTransferServiceInput {
  fromAccountId?: Id;
  toAccountId?: Id;
  amount?: number;
  date?: DateString;
  description?: string | null;
}

/**
 * Result type for transfer operations
 */
export interface TransferResult {
  transferId: Id;
  outboundTransaction: Transaction;
  inboundTransaction: Transaction;
}

export interface TransferService {
  getById(
    transferId: Id,
    userId: Id,
  ): Promise<Result.Result<TransferResult, string>>;
  create(
    input: CreateTransferServiceInput,
    userId: Id,
  ): Promise<Result.Result<TransferResult, string>>;
  update(
    transferId: Id,
    userId: Id,
    input: UpdateTransferServiceInput,
  ): Promise<Result.Result<TransferResult, string>>;
  delete(transferId: Id, userId: Id): Promise<Result.Result<void, string>>;
}
