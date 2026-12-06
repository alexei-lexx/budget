import { describe, expect, it, vi } from "vitest";
import { fakeAccount } from "../utils/test-utils/models/account-fakes";
import {
  fakeExpense,
  fakeIncome,
  fakeRefund,
  fakeTransaction,
  fakeTransferIn,
  fakeTransferOut,
} from "../utils/test-utils/models/transaction-fakes";
import { Ledger } from "./ledger";
import { ModelError } from "./model-error";

type FindAccounts = Parameters<Ledger["accountsToUpdate"]>[0];

describe("Ledger", () => {
  describe("created", () => {
    // Happy path

    it("applies expense to account balance", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const transaction = fakeExpense({ accountId: account.id, amount: 30 });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .created(transaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // 100 - 30 = 70
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 70 }),
      ]);
    });

    it("applies income to account balance", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const transaction = fakeIncome({ accountId: account.id, amount: 30 });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .created(transaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // 100 + 30 = 130
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 130 }),
      ]);
    });

    it("applies refund to account balance", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const transaction = fakeRefund({ accountId: account.id, amount: 30 });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .created(transaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // 100 + 30 = 130
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 130 }),
      ]);
    });

    it("applies inbound transfer to account balance", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const transaction = fakeTransferIn({ accountId: account.id, amount: 30 });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .created(transaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // 100 + 30 = 130
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 130 }),
      ]);
    });

    it("applies outbound transfer to account balance", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const transaction = fakeTransferOut({
        accountId: account.id,
        amount: 30,
      });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .created(transaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // 100 - 30 = 70
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 70 }),
      ]);
    });

    it("adds up transactions on same account", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const firstTransaction = fakeExpense({
        accountId: account.id,
        amount: 30,
      });
      const secondTransaction = fakeExpense({
        accountId: account.id,
        amount: 20,
      });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .created(firstTransaction)
        .created(secondTransaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // 100 - 30 - 20 = 50
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 50 }),
      ]);
      expect(findAccounts).toHaveBeenCalledExactlyOnceWith([account.id]);
    });

    it("applies transactions to their own accounts", async () => {
      // Arrange
      const expenseAccount = fakeAccount({ transactionBalance: 100 });
      const incomeAccount = fakeAccount({ transactionBalance: 10 });
      const expenseTransaction = fakeExpense({
        accountId: expenseAccount.id,
        amount: 30,
      });
      const incomeTransaction = fakeIncome({
        accountId: incomeAccount.id,
        amount: 5,
      });
      // Returns both accounts
      const findAccounts = vi
        .fn<FindAccounts>()
        .mockResolvedValue([incomeAccount, expenseAccount]);

      // Act
      const result = await new Ledger()
        .created(expenseTransaction)
        .created(incomeTransaction)
        .accountsToUpdate(findAccounts);

      // Assert
      expect(result).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: expenseAccount.id,
            transactionBalance: 70,
          }),
          expect.objectContaining({
            id: incomeAccount.id,
            transactionBalance: 15,
          }),
        ]),
      );
    });
  });

  describe("updated", () => {
    // Happy path

    it("applies amount change", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const existingTransaction = fakeExpense({
        accountId: account.id,
        amount: 30,
      });
      const updatedTransaction = fakeTransaction({
        ...existingTransaction.toData(),
        amount: 20,
      });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .updated(existingTransaction, updatedTransaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // 100 + 30 (revert expense) - 20 (apply expense) = 110
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 110 }),
      ]);
    });

    it("applies type change", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const existingTransaction = fakeExpense({
        accountId: account.id,
        amount: 30,
      });
      const updatedTransaction = fakeTransaction({
        ...existingTransaction.toData(),
        type: "INCOME",
      });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .updated(existingTransaction, updatedTransaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // 100 + 30 (revert expense) + 30 (apply income) = 160
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 160 }),
      ]);
    });

    it("moves transaction to other account", async () => {
      // Arrange
      const oldAccount = fakeAccount({ transactionBalance: 100 });
      const newAccount = fakeAccount({ transactionBalance: 0 });
      const existingTransaction = fakeExpense({
        accountId: oldAccount.id,
        amount: 30,
      });
      const updatedTransaction = fakeTransaction({
        ...existingTransaction.toData(),
        accountId: newAccount.id,
      });
      // Returns both accounts
      const findAccounts = vi
        .fn<FindAccounts>()
        .mockResolvedValue([oldAccount, newAccount]);

      // Act
      const result = await new Ledger()
        .updated(existingTransaction, updatedTransaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // Old: 100 + 30 (revert expense) = 130
      // New: 0 - 30 (apply expense) = -30
      expect(result).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: oldAccount.id,
            transactionBalance: 130,
          }),
          expect.objectContaining({
            id: newAccount.id,
            transactionBalance: -30,
          }),
        ]),
      );
    });

    it("moves transaction to other account with new amount and type", async () => {
      // Arrange
      const oldAccount = fakeAccount({ transactionBalance: 100 });
      const newAccount = fakeAccount({ transactionBalance: 0 });
      const existingTransaction = fakeExpense({
        accountId: oldAccount.id,
        amount: 30,
      });
      const updatedTransaction = fakeTransaction({
        ...existingTransaction.toData(),
        type: "INCOME",
        accountId: newAccount.id,
        amount: 20,
      });
      // Returns both accounts
      const findAccounts = vi
        .fn<FindAccounts>()
        .mockResolvedValue([oldAccount, newAccount]);

      // Act
      const result = await new Ledger()
        .updated(existingTransaction, updatedTransaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // Old: 100 + 30 (revert expense) = 130
      // New: 0 + 20 (apply income) = 20
      expect(result).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: oldAccount.id,
            transactionBalance: 130,
          }),
          expect.objectContaining({
            id: newAccount.id,
            transactionBalance: 20,
          }),
        ]),
      );
    });

    it("skips balance change when account and amount stay same", async () => {
      // Arrange
      const existingTransaction = fakeExpense();
      const updatedTransaction = fakeTransaction({
        ...existingTransaction.toData(),
        description: "Changed description",
      });
      const findAccounts = vi.fn<FindAccounts>();

      // Act
      const result = await new Ledger()
        .updated(existingTransaction, updatedTransaction)
        .accountsToUpdate(findAccounts);

      // Assert
      expect(result).toEqual([]);
      expect(findAccounts).not.toHaveBeenCalled();
    });

    it("skips balance change when type changes without sign change", async () => {
      // Arrange
      const existingTransaction = fakeIncome();
      const updatedTransaction = fakeTransaction({
        ...existingTransaction.toData(),
        type: "REFUND",
      });
      const findAccounts = vi.fn<FindAccounts>();

      // Act
      const result = await new Ledger()
        .updated(existingTransaction, updatedTransaction)
        .accountsToUpdate(findAccounts);

      // Assert
      expect(result).toEqual([]);
      expect(findAccounts).not.toHaveBeenCalled();
    });

    // Validation failures

    it("fails when transactions are different", () => {
      // Arrange
      const ledger = new Ledger();

      // Act & Assert
      expect(() => ledger.updated(fakeExpense(), fakeExpense())).toThrow(
        new ModelError(
          "Ledger update requires two versions of one transaction",
        ),
      );
    });
  });

  describe("archived", () => {
    // Happy path

    it("reverts expense from account balance", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const transaction = fakeExpense({ accountId: account.id, amount: 30 });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .archived(transaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // 100 + 30 = 130
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 130 }),
      ]);
    });

    it("reverts income from account balance", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const transaction = fakeIncome({ accountId: account.id, amount: 30 });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .archived(transaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // 100 - 30 = 70
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 70 }),
      ]);
    });

    it("reverts refund from account balance", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const transaction = fakeRefund({ accountId: account.id, amount: 30 });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .archived(transaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // 100 - 30 = 70
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 70 }),
      ]);
    });

    it("reverts inbound transfer from account balance", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const transaction = fakeTransferIn({ accountId: account.id, amount: 30 });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .archived(transaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // 100 - 30 = 70
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 70 }),
      ]);
    });

    it("reverts outbound transfer from account balance", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const transaction = fakeTransferOut({
        accountId: account.id,
        amount: 30,
      });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .archived(transaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // 100 + 30 = 130
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 130 }),
      ]);
    });
  });

  describe("accountsToUpdate", () => {
    // Happy path

    it("sums changes of different actions on same account", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const createdTransaction = fakeExpense({
        accountId: account.id,
        amount: 30,
      });
      const archivedTransaction = fakeIncome({
        accountId: account.id,
        amount: 10,
      });
      const existingTransaction = fakeExpense({
        accountId: account.id,
        amount: 5,
      });
      const updatedTransaction = fakeTransaction({
        ...existingTransaction.toData(),
        amount: 15,
      });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .created(createdTransaction)
        .archived(archivedTransaction)
        .updated(existingTransaction, updatedTransaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // 100 - 30 (create) - 10 (archive) + 5 - 15 (update) = 50
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 50 }),
      ]);
      expect(findAccounts).toHaveBeenCalledExactlyOnceWith([account.id]);
    });

    it("sums changes when transfer accounts swap", async () => {
      // Arrange
      // Transfer A -> B becomes B -> A
      const accountA = fakeAccount({ transactionBalance: 100 });
      const accountB = fakeAccount({ transactionBalance: 100 });
      const outboundTransaction = fakeTransferOut({
        accountId: accountA.id,
        amount: 40,
      });
      const updatedOutboundTransaction = fakeTransaction({
        ...outboundTransaction.toData(),
        accountId: accountB.id,
      });
      const inboundTransaction = fakeTransferIn({
        accountId: accountB.id,
        amount: 40,
      });
      const updatedInboundTransaction = fakeTransaction({
        ...inboundTransaction.toData(),
        accountId: accountA.id,
      });
      // Returns both accounts
      const findAccounts = vi
        .fn<FindAccounts>()
        .mockResolvedValue([accountA, accountB]);

      // Act
      const result = await new Ledger()
        .updated(outboundTransaction, updatedOutboundTransaction)
        .updated(inboundTransaction, updatedInboundTransaction)
        .accountsToUpdate(findAccounts);

      // Assert
      // A: 100 + 40 (revert outbound) + 40 (apply inbound) = 180
      // B: 100 - 40 (apply outbound) - 40 (revert inbound) = 20
      expect(result).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: accountA.id,
            transactionBalance: 180,
          }),
          expect.objectContaining({
            id: accountB.id,
            transactionBalance: 20,
          }),
        ]),
      );
      expect(findAccounts).toHaveBeenCalledOnce();
      expect(findAccounts.mock.calls[0]?.[0]).toHaveLength(2);
      expect(findAccounts).toHaveBeenCalledWith(
        expect.arrayContaining([accountA.id, accountB.id]),
      );
    });

    it("updates account when balance stays same", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const archivedTransaction = fakeExpense({
        accountId: account.id,
        amount: 30,
      });
      const createdTransaction = fakeExpense({
        accountId: account.id,
        amount: 30,
      });
      // Returns account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .archived(archivedTransaction)
        .created(createdTransaction)
        .accountsToUpdate(findAccounts);

      // Assert
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 100 }),
      ]);
    });

    it("updates archived account", async () => {
      // Arrange
      const account = fakeAccount({
        transactionBalance: 100,
        isArchived: true,
      });
      const transaction = fakeExpense({ accountId: account.id, amount: 30 });
      // Returns archived account
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([account]);

      // Act
      const result = await new Ledger()
        .archived(transaction)
        .accountsToUpdate(findAccounts);

      // Assert
      expect(result).toEqual([
        expect.objectContaining({
          id: account.id,
          transactionBalance: 130,
          isArchived: true,
        }),
      ]);
    });

    it("ignores extra accounts from lookup", async () => {
      // Arrange
      const account = fakeAccount({ transactionBalance: 100 });
      const transaction = fakeExpense({ accountId: account.id, amount: 30 });
      // Returns requested account and one more
      const findAccounts = vi
        .fn<FindAccounts>()
        .mockResolvedValue([fakeAccount(), account]);

      // Act
      const result = await new Ledger()
        .created(transaction)
        .accountsToUpdate(findAccounts);

      // Assert
      expect(result).toEqual([
        expect.objectContaining({ id: account.id, transactionBalance: 70 }),
      ]);
    });

    it("skips lookup when nothing is recorded", async () => {
      // Arrange
      const findAccounts = vi.fn<FindAccounts>();

      // Act
      const result = await new Ledger().accountsToUpdate(findAccounts);

      // Assert
      expect(result).toEqual([]);
      expect(findAccounts).not.toHaveBeenCalled();
    });

    // Validation failures

    it("fails when one of accounts is missing", async () => {
      // Arrange
      const foundAccount = fakeAccount();
      const missingAccount = fakeAccount();
      const foundAccountTransaction = fakeExpense({
        accountId: foundAccount.id,
      });
      const missingAccountTransaction = fakeExpense({
        accountId: missingAccount.id,
      });
      // Returns only found account
      const findAccounts = vi
        .fn<FindAccounts>()
        .mockResolvedValue([foundAccount]);

      // Act & Assert
      await expect(
        new Ledger()
          .created(foundAccountTransaction)
          .created(missingAccountTransaction)
          .accountsToUpdate(findAccounts),
      ).rejects.toThrow(
        new ModelError(
          `Ledger lookup did not return account ${missingAccount.id}`,
        ),
      );
    });

    it("fails when lookup returns no accounts", async () => {
      // Arrange
      const transaction = fakeExpense();
      // Returns no accounts
      const findAccounts = vi.fn<FindAccounts>().mockResolvedValue([]);

      // Act & Assert
      await expect(
        new Ledger().created(transaction).accountsToUpdate(findAccounts),
      ).rejects.toThrow(
        new ModelError(
          `Ledger lookup did not return account ${transaction.accountId}`,
        ),
      );
    });

    // Dependency failures

    it("fails when lookup rejects", async () => {
      // Arrange
      const transaction = fakeExpense();
      // Rejects with unexpected error
      const findAccounts = vi
        .fn<FindAccounts>()
        .mockRejectedValue(new Error("Something went wrong"));

      // Act & Assert
      await expect(
        new Ledger().created(transaction).accountsToUpdate(findAccounts),
      ).rejects.toThrow("Something went wrong");
    });
  });
});
