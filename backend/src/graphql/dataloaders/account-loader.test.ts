import DataLoader from "dataloader";
import { Result } from "effect";
import { GraphQLError } from "graphql";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { Logger } from "../../ports/providers/logger";
import { AccountService } from "../../ports/services/account-service";
import { fakeAccount } from "../../test-utils/models/account-fakes";
import { createMockLogger } from "../../test-utils/providers/logger-mocks";
import { createMockAccountService } from "../../test-utils/services/account-service-mocks";
import { toId } from "../../types/id";
import { batchLoadAccounts, createAccountLoader } from "./account-loader";

describe("Account Batch Loader", () => {
  let deps: {
    accountService: Mocked<AccountService>;
    logger: Mocked<Logger>;
  };

  beforeEach(() => {
    deps = {
      accountService: createMockAccountService(),
      logger: createMockLogger(),
    };
  });

  describe("batchLoadAccounts", () => {
    it("batch-loads 5 valid account IDs and returns correct data", async () => {
      // Create 5 fake accounts
      const account1 = fakeAccount({
        id: toId("acc-1"),
        name: "Checking",
        isArchived: false,
      });
      const account2 = fakeAccount({
        id: toId("acc-2"),
        name: "Savings",
        isArchived: true,
      });
      const account3 = fakeAccount({
        id: toId("acc-3"),
        name: "Cash",
        isArchived: false,
      });
      const account4 = fakeAccount({
        id: toId("acc-4"),
        name: "Credit",
        isArchived: true,
      });
      const account5 = fakeAccount({
        id: toId("acc-5"),
        name: "Investment",
        isArchived: false,
      });

      // Mock service to return accounts
      deps.accountService.findManyWithArchivedByIds.mockResolvedValue(
        Result.succeed([account3, account4, account1, account2, account5]),
      );

      const result = await batchLoadAccounts(
        {
          accountIds: [
            toId("acc-1"),
            toId("acc-2"),
            toId("acc-3"),
            toId("acc-4"),
            toId("acc-5"),
          ],
          userId: toId("test-user-id"),
        },
        deps,
      );

      expect(result).toHaveLength(5);

      expect(result[0]).toEqual({
        id: "acc-1",
        name: "Checking",
        isArchived: false,
      });

      expect(result[1]).toEqual({
        id: "acc-2",
        name: "Savings",
        isArchived: true,
      });

      expect(result[2]).toEqual({
        id: "acc-3",
        name: "Cash",
        isArchived: false,
      });

      expect(result[3]).toEqual({
        id: "acc-4",
        name: "Credit",
        isArchived: true,
      });

      expect(result[4]).toEqual({
        id: "acc-5",
        name: "Investment",
        isArchived: false,
      });
    });

    it("handles mix of valid and non-existent accounts with stub data", async () => {
      const validAccount = fakeAccount({ id: toId("acc-valid") });

      deps.accountService.findManyWithArchivedByIds.mockResolvedValue(
        Result.succeed([validAccount]),
      );

      const result = await batchLoadAccounts(
        {
          accountIds: [toId("acc-valid"), toId("acc-missing")],
          userId: toId("test-user-id"),
        },
        deps,
      );

      expect(result).toHaveLength(2);

      expect(result[0]).toEqual({
        id: "acc-valid",
        name: validAccount.name,
        isArchived: validAccount.isArchived,
      });

      // Missing account should return stub data
      expect(result[1]).toEqual({
        id: "acc-missing",
        name: "Unknown",
        isArchived: false,
      });
    });

    it("handles duplicate IDs by deduplicating and preserving order", async () => {
      const account = fakeAccount({ id: toId("acc-1") });

      deps.accountService.findManyWithArchivedByIds.mockResolvedValue(
        Result.succeed([account]),
      );

      const result = await batchLoadAccounts(
        {
          accountIds: [toId("acc-1"), toId("acc-1"), toId("acc-1")],
          userId: toId("test-user-id"),
        },
        deps,
      );

      // Should still return 3 items (same count as input), all with same account data
      expect(result).toHaveLength(3);

      result.forEach((acc) => {
        expect(acc).toEqual({
          id: "acc-1",
          name: account.name,
          isArchived: account.isArchived,
        });
      });
    });

    it("returns empty array for empty input", async () => {
      const result = await batchLoadAccounts(
        { accountIds: [], userId: toId("test-user-id") },
        deps,
      );

      expect(result).toEqual([]);
      expect(
        deps.accountService.findManyWithArchivedByIds,
      ).not.toHaveBeenCalled();
    });

    it("fails with GraphQLError when service fails", async () => {
      // Arrange

      // Service returns failure
      deps.accountService.findManyWithArchivedByIds.mockResolvedValue(
        Result.fail("Service failure"),
      );

      // Act
      const promise = batchLoadAccounts(
        { accountIds: [toId("acc-1")], userId: toId("test-user-id") },
        deps,
      );

      // Assert
      await expect(promise).rejects.toThrow(GraphQLError);
      await expect(promise).rejects.toThrow("Service failure");
    });
  });

  describe("createAccountLoader", () => {
    it("creates DataLoader instance", () => {
      const loader = createAccountLoader({
        ...deps,
        getUserId: async () => toId("test-user-id"),
      });

      expect(loader).toBeInstanceOf(DataLoader);
    });

    it("batch-loads through DataLoader", async () => {
      const account = fakeAccount({ id: toId("acc-1") });

      deps.accountService.findManyWithArchivedByIds.mockResolvedValue(
        Result.succeed([account]),
      );

      const loader = createAccountLoader({
        ...deps,
        getUserId: async () => toId("test-user-id"),
      });

      const result = await loader.load(toId("acc-1"));

      expect(result).toEqual({
        id: "acc-1",
        name: account.name,
        isArchived: account.isArchived,
      });
    });
  });
});
