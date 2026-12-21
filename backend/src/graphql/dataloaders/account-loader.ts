import DataLoader from "dataloader";
import { GraphQLError } from "graphql";
import { Account } from "../../models/account";
import { Logger } from "../../ports/providers/logger";
import { AccountService } from "../../ports/services/account-service";
import { Id } from "../../types/id";
import { unwrapResultOrThrowAs } from "../../utils/result";
import { TransactionEmbeddedAccount } from "../embedded-types";

export type { TransactionEmbeddedAccount };

const createStubAccount = (id: string): TransactionEmbeddedAccount => ({
  id,
  name: "Unknown",
  isArchived: false,
});

/**
 * Batch load accounts by their IDs
 * Deduplicates IDs and returns results in the same order as input
 * Always returns account data (either real or stub with name "Unknown")
 *
 * @param accountIds - Array of account IDs to batch load
 * @param userId - Authenticated user ID for authorization scoping
 * @param accountService - Service instance for account lookups
 * @param logger - Logger for data consistency warnings and errors
 * @returns Array of accounts or stub data, in same order as input IDs
 */
export async function batchLoadAccounts(
  { accountIds, userId }: { accountIds: readonly Id[]; userId: Id },
  {
    accountService,
    logger,
  }: { accountService: AccountService; logger: Logger },
): Promise<TransactionEmbeddedAccount[]> {
  if (accountIds.length === 0) {
    return [];
  }

  // Deduplicate IDs while preserving original order mapping
  const uniqueIds = Array.from(new Set(accountIds));

  try {
    // Fetch all accounts in a single batch operation (including archived items)
    const result = await accountService.findManyWithArchivedByIds({
      ids: uniqueIds,
      userId,
    });
    const accounts = unwrapResultOrThrowAs(result, GraphQLError);

    // Create a map of ID to account (service returns arbitrary order)
    const accountMap = new Map<string, Account>();
    accounts.forEach((account) => {
      accountMap.set(account.id, account);
    });

    // Return results in original order, converting to embedded type
    return accountIds.map((id) => {
      const account = accountMap.get(id);

      if (!account) {
        // Log warning for missing accounts (data consistency edge case)
        logger.warn(`Missing account ${id} for transaction context`);
        // Return stub data instead of null
        return createStubAccount(id);
      }

      return {
        id: account.id,
        name: account.name,
        isArchived: account.isArchived,
      };
    });
  } catch (error) {
    logger.error("Error batch loading accounts:", error);
    throw error;
  }
}

/**
 * Create a DataLoader instance for accounts
 * Scoped per GraphQL request to ensure fresh data on each request
 *
 * @param accountService - Service instance for account lookups
 * @param getUserId - Function that returns the authenticated user ID (called during batch operations)
 * @param logger - Logger for data consistency warnings and errors
 * @returns DataLoader instance configured for account batching
 */
export function createAccountLoader({
  accountService,
  getUserId,
  logger,
}: {
  accountService: AccountService;
  getUserId: () => Promise<Id>;
  logger: Logger;
}): DataLoader<Id, TransactionEmbeddedAccount> {
  return new DataLoader(async (accountIds) => {
    const userId = await getUserId();
    return batchLoadAccounts(
      { accountIds, userId },
      { accountService, logger },
    );
  });
}
