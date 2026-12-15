import { Id } from "../types/id";
import { Account } from "./account";
import { ModelError } from "./model-error";
import { Transaction } from "./transaction";

/**
 * Collects the balance changes that transaction writes make to accounts.
 * Gives the accounts with their new balances in one step.
 */
export class Ledger {
  private readonly deltaByAccountId = new Map<Id, number>();

  created(transaction: Transaction): Ledger {
    this.addDelta(transaction.accountId, transaction.signedAmount);

    return this;
  }

  updated(
    existingTransaction: Transaction,
    updatedTransaction: Transaction,
  ): Ledger {
    if (existingTransaction.id !== updatedTransaction.id) {
      throw new ModelError(
        "Ledger update requires two versions of one transaction",
      );
    }

    const isBalanceAffected =
      existingTransaction.accountId !== updatedTransaction.accountId ||
      existingTransaction.signedAmount !== updatedTransaction.signedAmount;

    if (!isBalanceAffected) {
      return this;
    }

    return this.archived(existingTransaction).created(updatedTransaction);
  }

  archived(transaction: Transaction): Ledger {
    this.addDelta(transaction.accountId, -transaction.signedAmount);

    return this;
  }

  /**
   * Gives the accounts that the recorded actions touch, with new balances.
   * @param findAccounts - Gives the accounts for the IDs; can give more accounts
   * @returns The accounts with new balances
   * @throws If an account is missing, because it means a bug or corrupt data
   */
  async accountsToUpdate(
    findAccounts: (accountIds: readonly Id[]) => Promise<readonly Account[]>,
  ): Promise<Account[]> {
    if (this.deltaByAccountId.size === 0) {
      return [];
    }

    const accounts = await findAccounts([...this.deltaByAccountId.keys()]);

    const accountsToUpdate: Account[] = [];

    for (const [accountId, delta] of this.deltaByAccountId) {
      const account = accounts.find((account) => account.id === accountId);
      if (!account) {
        throw new ModelError(
          `Ledger lookup did not return account ${accountId}`,
        );
      }

      accountsToUpdate.push(account.increaseBalanceBySignedAmount(delta));
    }

    return accountsToUpdate;
  }

  private addDelta(accountId: Id, delta: number): void {
    const currentDelta = this.deltaByAccountId.get(accountId) ?? 0;

    this.deltaByAccountId.set(accountId, currentDelta + delta);
  }
}
