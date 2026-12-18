import { Result } from "effect";
import { z } from "zod";
import { AccountDto, toAccountDto } from "../../agent-dtos/account-dto";
import { AccountService } from "../../ports/services/account-service";
import { Id, toId } from "../../types/id";
import { buildGuideTokensField, verifyGuideTokens } from "./guides";
import { RECENT_WINDOW_TEXT, isRecentlyCreated } from "./recently-created";
import { Tool } from "./tool";

const requiredGuides = ["basics"] as const;

export async function deleteAccount(
  {
    id,
    guideTokens,
  }: {
    id: Id;
    guideTokens: string[];
  },
  {
    accountService,
    userId,
  }: {
    accountService: AccountService;
    userId: Id;
  },
): Promise<Result.Result<AccountDto, string>> {
  const verification = verifyGuideTokens({
    guideTokens,
    requiredGuides,
  });
  if (Result.isFailure(verification)) return Result.fail(verification.failure);

  const lookup = await accountService.findMany(userId, "ACTIVE");
  if (Result.isFailure(lookup)) return Result.fail(lookup.failure);

  const account = lookup.success.find((candidate) => candidate.id === id);
  if (!account) return Result.fail("Account not found");

  if (!isRecentlyCreated(account.createdAt)) {
    return Result.fail(
      `Only accounts created within the last ${RECENT_WINDOW_TEXT} can be deleted by an agent. Delete older accounts in the app.`,
    );
  }

  const result = await accountService.delete({ id, userId });

  return Result.map(result, toAccountDto);
}

const inputSchema = z.object({
  id: z.uuid().transform(toId).describe("Account ID to delete"),
  guideTokens: buildGuideTokensField(requiredGuides),
});

const description = `
Delete an existing account.

- Only accounts created within the last ${RECENT_WINDOW_TEXT} can be deleted
- The account's transactions are kept
`.trim();

export function createDeleteAccountTool(deps: {
  accountService: AccountService;
  userId: Id;
}): Tool<{
  id: Id;
  guideTokens: string[];
}> {
  return {
    name: "delete_account",
    description,
    inputSchema,
    annotations: { destructiveHint: true },
    run: (input) => deleteAccount(input, deps),
  };
}
