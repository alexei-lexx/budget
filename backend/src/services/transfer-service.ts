import { randomUUID } from "crypto";
import { Result } from "effect";
import { Account } from "../models/account";
import { ModelError } from "../models/model-error";
import { Transaction } from "../models/transaction";
import { AccountRepository } from "../ports/account-repository";
import { AtomicWriter } from "../ports/atomic-writer";
import { TransactionRepository } from "../ports/transaction-repository";
import { DateString } from "../types/date-string";

const ACCOUNT_NOT_FOUND_ERROR = "Account not found or doesn't belong to user";
const SELF_TRANSFER_ERROR = "Cannot transfer money to the same account";
const TRANSFER_NOT_FOUND_ERROR = "Transfer not found or doesn't belong to user";

function currencyMismatchFailure(
  fromCurrency: string,
  toCurrency: string,
): Result.Result<never, string> {
  return Result.fail(
    `Cannot transfer between accounts with different currencies. Source account uses ${fromCurrency}, destination account uses ${toCurrency}`,
  );
}

/**
 * Input type for creating transfers between accounts
 */
export interface CreateTransferServiceInput {
  fromAccountId: string;
  toAccountId: string;
  amount: number;
  date: DateString;
  description?: string | null;
}

/**
 * Input type for updating transfers between accounts
 */
export interface UpdateTransferServiceInput {
  fromAccountId?: string;
  toAccountId?: string;
  amount?: number;
  date?: DateString;
  description?: string | null;
}

/**
 * Result type for transfer operations
 */
export interface TransferResult {
  transferId: string;
  outboundTransaction: Transaction;
  inboundTransaction: Transaction;
}

/**
 * Transfer service class for handling account-to-account transfers
 * Implements the service layer pattern for transfer operations
 */
export class TransferService {
  private accountRepository: AccountRepository;
  private transactionRepository: TransactionRepository;
  private atomicWriter: AtomicWriter;

  constructor(deps: {
    accountRepository: AccountRepository;
    transactionRepository: TransactionRepository;
    atomicWriter: AtomicWriter;
  }) {
    this.accountRepository = deps.accountRepository;
    this.transactionRepository = deps.transactionRepository;
    this.atomicWriter = deps.atomicWriter;
  }

  /**
   * Get a transfer by ID with its paired transactions
   * @param transferId - The transfer ID to retrieve
   * @param userId - The user ID owning the transfer
   * @returns The transfer result (undefined if not found), or a failure reason
   */
  async getTransfer(
    transferId: string,
    userId: string,
  ): Promise<Result.Result<TransferResult | undefined, string>> {
    return this.fetchValidatedTransfer(transferId, userId);
  }

  /**
   * Create a transfer between two accounts
   * Creates two linked transactions: TRANSFER_OUT from source, TRANSFER_IN to destination
   * @param input - Transfer creation input
   * @param userId - The user ID creating the transfer
   * @returns The created transfer with ID and transaction pair, or a failure reason
   */
  async createTransfer(
    input: CreateTransferServiceInput,
    userId: string,
  ): Promise<Result.Result<TransferResult, string>> {
    // Validate not transferring to the same account (fail fast before DB calls)
    if (input.fromAccountId === input.toAccountId) {
      return Result.fail(SELF_TRANSFER_ERROR);
    }

    // Validate both accounts exist and belong to user
    const sourceAccount = await this.accountRepository.findOneById({
      id: input.fromAccountId,
      userId,
    });
    if (!sourceAccount) {
      return Result.fail(ACCOUNT_NOT_FOUND_ERROR);
    }

    const destAccount = await this.accountRepository.findOneById({
      id: input.toAccountId,
      userId,
    });
    if (!destAccount) {
      return Result.fail(ACCOUNT_NOT_FOUND_ERROR);
    }

    // Validate accounts have the same currency
    if (sourceAccount.currency !== destAccount.currency) {
      return currencyMismatchFailure(
        sourceAccount.currency,
        destAccount.currency,
      );
    }

    // Generate a unique transfer ID to link the two transactions
    const transferId = randomUUID();

    // Build the outbound transaction (TRANSFER_OUT)
    const outboundTransactionResult = Result.try({
      try: () =>
        Transaction.create({
          userId,
          account: sourceAccount,
          type: "TRANSFER_OUT",
          amount: input.amount,
          date: input.date,
          description: input.description || undefined,
          transferId,
        }),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(outboundTransactionResult))
      return Result.fail(outboundTransactionResult.failure);
    const outboundTransaction = outboundTransactionResult.success;

    // Build the inbound transaction (TRANSFER_IN)
    const inboundTransactionResult = Result.try({
      try: () =>
        Transaction.create({
          userId,
          account: destAccount,
          type: "TRANSFER_IN",
          amount: input.amount,
          date: input.date,
          description: input.description || undefined,
          transferId,
        }),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(inboundTransactionResult))
      return Result.fail(inboundTransactionResult.failure);
    const inboundTransaction = inboundTransactionResult.success;

    const sourceAccountToUpdate = sourceAccount.increaseBalanceBySignedAmount(
      outboundTransaction.signedAmount,
    );
    const destAccountToUpdate = destAccount.increaseBalanceBySignedAmount(
      inboundTransaction.signedAmount,
    );

    await this.atomicWriter.commit({
      transactionsToCreate: [outboundTransaction, inboundTransaction],
      accountsToUpdate: [sourceAccountToUpdate, destAccountToUpdate],
    });

    return Result.succeed({
      transferId,
      outboundTransaction,
      inboundTransaction,
    });
  }

  /**
   * Delete a transfer by removing both paired transactions
   * @param transferId - The transfer ID to delete
   * @param userId - The user ID requesting the deletion
   * @returns Success, or a failure reason if the transfer wasn't found or couldn't be deleted
   */
  async deleteTransfer(
    transferId: string,
    userId: string,
  ): Promise<Result.Result<void, string>> {
    // Find the paired transactions for this transfer
    const transferTransactions =
      await this.transactionRepository.findManyByTransferId({
        transferId,
        userId,
      });

    // Validate transfer exists
    if (transferTransactions.length === 0) {
      return Result.fail(TRANSFER_NOT_FOUND_ERROR);
    }

    const outboundTransaction = transferTransactions.find(
      (transaction) => transaction.type === "TRANSFER_OUT",
    );
    const inboundTransaction = transferTransactions.find(
      (transaction) => transaction.type === "TRANSFER_IN",
    );
    if (!outboundTransaction || !inboundTransaction) {
      return Result.fail("Invalid transfer state: missing pair");
    }

    const sourceAccount = await this.accountRepository.findOneWithArchivedById({
      id: outboundTransaction.accountId,
      userId,
    });
    const destAccount = await this.accountRepository.findOneWithArchivedById({
      id: inboundTransaction.accountId,
      userId,
    });
    if (!sourceAccount || !destAccount) {
      return Result.fail("Account not found");
    }

    const outboundTransactionToArchiveResult = Result.try({
      try: () => outboundTransaction.archive(),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(outboundTransactionToArchiveResult)) {
      return Result.fail(outboundTransactionToArchiveResult.failure);
    }
    const outboundTransactionToArchive =
      outboundTransactionToArchiveResult.success;

    const inboundTransactionToArchiveResult = Result.try({
      try: () => inboundTransaction.archive(),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(inboundTransactionToArchiveResult)) {
      return Result.fail(inboundTransactionToArchiveResult.failure);
    }
    const inboundTransactionToArchive =
      inboundTransactionToArchiveResult.success;

    const sourceAccountToUpdate = sourceAccount.decreaseBalanceBySignedAmount(
      outboundTransaction.signedAmount,
    );
    const destAccountToUpdate = destAccount.decreaseBalanceBySignedAmount(
      inboundTransaction.signedAmount,
    );

    await this.atomicWriter.commit({
      transactionsToUpdate: [
        outboundTransactionToArchive,
        inboundTransactionToArchive,
      ],
      accountsToUpdate: [sourceAccountToUpdate, destAccountToUpdate],
    });

    return Result.void;
  }

  /**
   * Update a transfer by modifying both paired transactions atomically
   * @param transferId - The transfer ID to update
   * @param userId - The user ID requesting the update
   * @param input - Transfer update input
   * @returns The updated transfer with ID and transaction pair, or a failure reason
   */
  async updateTransfer(
    transferId: string,
    userId: string,
    input: UpdateTransferServiceInput,
  ): Promise<Result.Result<TransferResult, string>> {
    // Find and validate the existing transfer
    const existingTransferResult = await this.fetchValidatedTransfer(
      transferId,
      userId,
    );
    if (Result.isFailure(existingTransferResult)) {
      return Result.fail(existingTransferResult.failure);
    }

    const existingTransfer = existingTransferResult.success;
    if (!existingTransfer) {
      return Result.fail(TRANSFER_NOT_FOUND_ERROR);
    }

    const { outboundTransaction, inboundTransaction } = existingTransfer;

    // After change, source and destination accounts cannot be the same
    const newFromAccountId =
      input.fromAccountId ?? outboundTransaction.accountId;
    const newToAccountId = input.toAccountId ?? inboundTransaction.accountId;
    if (newFromAccountId === newToAccountId) {
      return Result.fail(SELF_TRANSFER_ERROR);
    }

    const oldSourceAccount =
      await this.accountRepository.findOneWithArchivedById({
        id: outboundTransaction.accountId,
        userId,
      });

    if (!oldSourceAccount) {
      return Result.fail(ACCOUNT_NOT_FOUND_ERROR);
    }

    const oldDestAccount = await this.accountRepository.findOneWithArchivedById(
      {
        id: inboundTransaction.accountId,
        userId,
      },
    );

    if (!oldDestAccount) {
      return Result.fail(ACCOUNT_NOT_FOUND_ERROR);
    }

    // Keep the old account when unchanged, so an archived one stays allowed
    let newSourceAccount = oldSourceAccount;
    if (input.fromAccountId && input.fromAccountId !== oldSourceAccount.id) {
      const account = await this.accountRepository.findOneById({
        id: input.fromAccountId,
        userId,
      });
      if (!account) {
        return Result.fail(ACCOUNT_NOT_FOUND_ERROR);
      }
      newSourceAccount = account;
    }

    // Keep the old account when unchanged, so an archived one stays allowed
    let newDestAccount = oldDestAccount;
    if (input.toAccountId && input.toAccountId !== oldDestAccount.id) {
      const account = await this.accountRepository.findOneById({
        id: input.toAccountId,
        userId,
      });
      if (!account) {
        return Result.fail(ACCOUNT_NOT_FOUND_ERROR);
      }
      newDestAccount = account;
    }

    // Validate accounts have the same currency
    if (newSourceAccount.currency !== newDestAccount.currency) {
      return currencyMismatchFailure(
        newSourceAccount.currency,
        newDestAccount.currency,
      );
    }

    const sharedUpdate = {
      amount: input.amount,
      date: input.date,
      description: input.description,
    };

    const outboundTransactionToUpdateResult = Result.try({
      try: () =>
        outboundTransaction.update(
          {
            ...sharedUpdate,
            account:
              newSourceAccount !== oldSourceAccount
                ? newSourceAccount
                : undefined,
          },
          // Transfers have no category
          { currentCategory: undefined },
        ),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(outboundTransactionToUpdateResult)) {
      return Result.fail(outboundTransactionToUpdateResult.failure);
    }
    const outboundTransactionToUpdate =
      outboundTransactionToUpdateResult.success;

    const inboundTransactionToUpdateResult = Result.try({
      try: () =>
        inboundTransaction.update(
          {
            ...sharedUpdate,
            account:
              newDestAccount !== oldDestAccount ? newDestAccount : undefined,
          },
          // Transfers have no category
          { currentCategory: undefined },
        ),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(inboundTransactionToUpdateResult)) {
      return Result.fail(inboundTransactionToUpdateResult.failure);
    }
    const inboundTransactionToUpdate = inboundTransactionToUpdateResult.success;

    const balanceAffected =
      // Amount changed
      outboundTransaction.amount !== outboundTransactionToUpdate.amount ||
      // Source account changed
      oldSourceAccount !== newSourceAccount ||
      // Destination account changed
      oldDestAccount !== newDestAccount;

    // Use a map to deduplicate accounts in case of overlaps
    const accountsToUpdate = new Map<string, Account>();

    if (balanceAffected) {
      // Process outbound transaction account adjustments
      if (oldSourceAccount === newSourceAccount) {
        // Same source account, adjust by difference in amount
        const sourceAccountToUpdate = oldSourceAccount
          .decreaseBalanceBySignedAmount(outboundTransaction.signedAmount)
          .increaseBalanceBySignedAmount(
            outboundTransactionToUpdate.signedAmount,
          );

        accountsToUpdate.set(sourceAccountToUpdate.id, sourceAccountToUpdate);
      } else {
        // Different source account, adjust old and new source accounts
        const oldSourceAccountToUpdate =
          oldSourceAccount.decreaseBalanceBySignedAmount(
            outboundTransaction.signedAmount,
          );

        const newSourceAccountToUpdate =
          newSourceAccount.increaseBalanceBySignedAmount(
            outboundTransactionToUpdate.signedAmount,
          );

        accountsToUpdate
          .set(oldSourceAccountToUpdate.id, oldSourceAccountToUpdate)
          .set(newSourceAccountToUpdate.id, newSourceAccountToUpdate);
      }

      // Process inbound transaction account adjustments
      if (oldDestAccount === newDestAccount) {
        // Same destination account, adjust by difference in amount
        const destAccountToUpdate = (
          accountsToUpdate.get(oldDestAccount.id) ?? oldDestAccount
        )
          .decreaseBalanceBySignedAmount(inboundTransaction.signedAmount)
          .increaseBalanceBySignedAmount(
            inboundTransactionToUpdate.signedAmount,
          );

        accountsToUpdate.set(destAccountToUpdate.id, destAccountToUpdate);
      } else {
        // Different destination account, adjust old and new destination accounts
        const oldDestAccountToUpdate = (
          accountsToUpdate.get(oldDestAccount.id) ?? oldDestAccount
        ).decreaseBalanceBySignedAmount(inboundTransaction.signedAmount);

        const newDestAccountToUpdate = (
          accountsToUpdate.get(newDestAccount.id) ?? newDestAccount
        ).increaseBalanceBySignedAmount(
          inboundTransactionToUpdate.signedAmount,
        );

        accountsToUpdate
          .set(oldDestAccountToUpdate.id, oldDestAccountToUpdate)
          .set(newDestAccountToUpdate.id, newDestAccountToUpdate);
      }
    }

    await this.atomicWriter.commit({
      transactionsToUpdate: [
        outboundTransactionToUpdate,
        inboundTransactionToUpdate,
      ],
      accountsToUpdate: Array.from(accountsToUpdate.values()),
    });

    return Result.succeed({
      transferId,
      outboundTransaction: outboundTransactionToUpdate.bumpVersion(),
      inboundTransaction: inboundTransactionToUpdate.bumpVersion(),
    });
  }

  private async fetchValidatedTransfer(
    transferId: string,
    userId: string,
  ): Promise<Result.Result<TransferResult | undefined, string>> {
    const transferTransactions =
      await this.transactionRepository.findManyByTransferId({
        transferId,
        userId,
      });

    if (transferTransactions.length === 0) {
      return Result.succeed(undefined);
    }

    if (transferTransactions.length !== 2) {
      return Result.fail(
        `Invalid transfer state: expected 2 transactions, found ${transferTransactions.length}`,
      );
    }

    const outboundTransaction = transferTransactions.find(
      (transaction) => transaction.type === "TRANSFER_OUT",
    );
    const inboundTransaction = transferTransactions.find(
      (transaction) => transaction.type === "TRANSFER_IN",
    );

    if (!outboundTransaction) {
      return Result.fail(
        "Invalid transfer state: missing TRANSFER_OUT transaction",
      );
    }

    if (!inboundTransaction) {
      return Result.fail(
        "Invalid transfer state: missing TRANSFER_IN transaction",
      );
    }

    return Result.succeed({
      transferId,
      outboundTransaction,
      inboundTransaction,
    });
  }
}
