import { Result } from "effect";
import { z } from "zod";
import { AccountDto, toAccountDto } from "../../langchain/tools/account-dto";
import { AccountService } from "../../services/account-service";
import { ENTITY_SCOPES, EntityScope } from "../../types/entity-scope";
import { buildGuideTokensField, verifyGuideTokens } from "./guides";
import { Tool } from "./tool";

const requiredGuides = ["basics"] as const;

export async function getAccounts(
  { scope, guideTokens }: { scope: EntityScope; guideTokens: string[] },
  {
    accountService,
    userId,
  }: {
    accountService: AccountService;
    userId: string;
  },
): Promise<Result.Result<AccountDto[], string>> {
  const verification = verifyGuideTokens({
    guideTokens,
    requiredGuides,
  });
  if (Result.isFailure(verification)) return Result.fail(verification.failure);

  const result = await accountService.getAccountsByUser(userId, scope);

  return Result.map(result, (accounts) => accounts.map(toAccountDto));
}

const inputSchema = z.object({
  scope: z
    .enum(ENTITY_SCOPES)
    .describe(
      "Which accounts to retrieve: active (non-archived) only, archived only, all (both active and archived)",
    ),
  guideTokens: buildGuideTokensField(requiredGuides),
});

export function createGetAccountsTool(deps: {
  accountService: AccountService;
  userId: string;
}): Tool<{ scope: EntityScope; guideTokens: string[] }> {
  return {
    name: "get_accounts",
    description: "Get user accounts filtered by scope.",
    inputSchema,
    run: (input) => getAccounts(input, deps),
  };
}
