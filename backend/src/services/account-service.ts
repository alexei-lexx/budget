import { Result } from "effect";
import {
  Account,
  CreateAccountInput,
  UpdateAccountInput,
} from "../models/account";
import { ModelError } from "../models/model-error";
import { AccountRepository } from "../ports/repositories/account-repository";
import { TransactionRepository } from "../ports/repositories/transaction-repository";
import { AccountService } from "../ports/services/account-service";
import { EntityScope } from "../types/entity-scope";
import { Id } from "../types/id";

/**
 * Account service class for handling business logic and cross-repository operations
 * Implements the service layer pattern for account operations
 */
export class AccountServiceImpl implements AccountService {
  constructor(
    private accountRepository: AccountRepository,
    private transactionRepository: TransactionRepository,
  ) {}

  /**
   * Get accounts for a user filtered by scope
   * @param userId - The user ID to get accounts for
   * @param scope - Which accounts to include (active, archived, or all)
   * @returns List of accounts matching the scope
   */
  async findMany(
    userId: Id,
    scope: EntityScope,
  ): Promise<Result.Result<Account[], string>> {
    if (scope === "ACTIVE") {
      return Result.succeed(
        await this.accountRepository.findManyByUserId(userId),
      );
    }

    const accounts =
      await this.accountRepository.findManyWithArchivedByUserId(userId);

    if (scope === "ALL") {
      return Result.succeed(accounts);
    }

    return Result.succeed(accounts.filter((account) => account.isArchived));
  }

  /**
   * Get active and archived accounts of a user by their IDs
   * @param userId - The user ID to scope the lookup to
   * @param ids - Account IDs to look up
   * @returns Accounts found for the IDs, in arbitrary order
   */
  async findManyWithArchivedByIds({
    userId,
    ids,
  }: {
    userId: Id;
    ids: readonly Id[];
  }): Promise<Result.Result<Account[], string>> {
    return Result.succeed(
      await this.accountRepository.findManyWithArchivedByIds({ ids, userId }),
    );
  }

  /**
   * Create a new account for a user
   * @param input - Account creation input
   * @returns The created account, or a failure reason
   */
  async create(
    input: CreateAccountInput,
  ): Promise<Result.Result<Account, string>> {
    const accountResult = Result.try({
      try: () => Account.create(input),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(accountResult)) return accountResult;

    const account = accountResult.success;

    if (
      await this.isDuplicateName({ userId: account.userId, name: account.name })
    ) {
      return Result.fail(`Account "${account.name}" already exists`);
    }

    await this.accountRepository.create(account);
    return Result.succeed(account);
  }

  /**
   * Update an account
   * Enforces business rule: cannot change currency if account has existing transactions
   * @param id - Account ID to update
   * @param userId - User ID for authorization
   * @param input - Account update input
   * @returns The updated account, or a failure reason
   */
  async update({
    id,
    userId,
    input,
  }: {
    id: Id;
    userId: Id;
    input: UpdateAccountInput;
  }): Promise<Result.Result<Account, string>> {
    // Fetch existing account
    const existingAccount = await this.accountRepository.findOneById({
      id,
      userId,
    });

    if (!existingAccount) {
      return Result.fail("Account not found");
    }

    const updatedAccountResult = Result.try({
      try: () => existingAccount.update(input),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(updatedAccountResult)) return updatedAccountResult;

    const updatedAccount = updatedAccountResult.success;

    // Check for duplicate names if name is being updated
    if (
      updatedAccount.name !== existingAccount.name &&
      (await this.isDuplicateName({
        userId,
        name: updatedAccount.name,
        excludeId: id,
      }))
    ) {
      return Result.fail(`Account "${updatedAccount.name}" already exists`);
    }

    // If currency is being changed, check for existing transactions
    if (existingAccount.currency !== updatedAccount.currency) {
      const hasTransactions =
        await this.transactionRepository.hasTransactionsForAccount({
          accountId: id,
          userId,
        });

      if (hasTransactions) {
        return Result.fail(
          "Cannot change currency for account that has existing transactions. Please create a new account with the desired currency instead.",
        );
      }
    }

    return Result.succeed(await this.accountRepository.update(updatedAccount));
  }

  /**
   * Archive (soft-delete) an account
   * @param id - Account ID to archive
   * @param userId - User ID for authorization
   * @returns The archived account, or a failure reason
   */
  async delete({
    id,
    userId,
  }: {
    id: Id;
    userId: Id;
  }): Promise<Result.Result<Account, string>> {
    const existingAccount = await this.accountRepository.findOneById({
      id,
      userId,
    });

    if (!existingAccount) {
      return Result.fail("Account not found");
    }

    const archivedAccountResult = Result.try({
      try: () => existingAccount.archive(),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(archivedAccountResult)) return archivedAccountResult;

    return Result.succeed(
      await this.accountRepository.update(archivedAccountResult.success),
    );
  }

  private async isDuplicateName({
    userId,
    name,
    excludeId,
  }: {
    userId: Id;
    name: string;
    excludeId?: Id;
  }): Promise<boolean> {
    const existingAccounts =
      await this.accountRepository.findManyByUserId(userId);

    const duplicateAccount = existingAccounts.find(
      (account) =>
        account.name.toLowerCase() === name.toLowerCase() &&
        account.id !== excludeId,
    );

    return Boolean(duplicateAccount);
  }
}
