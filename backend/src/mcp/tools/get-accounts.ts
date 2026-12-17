import { Result } from "effect";
import { z } from "zod";
import { AccountDto, toAccountDto } from "../../agent-dtos/account-dto";
import { AccountService } from "../../ports/services/account-service";
import { ENTITY_SCOPES, EntityScope } from "../../types/entity-scope";
import { Id } from "../../types/id";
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
    userId: Id;
  },
): Promise<Result.Result<AccountDto[], string>> {
  const verification = verifyGuideTokens({
    guideTokens,
    requiredGuides,
  });
  if (Result.isFailure(verification)) return Result.fail(verification.failure);

  const result = await accountService.findMany(userId, scope);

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
  userId: Id;
}): Tool<{ scope: EntityScope; guideTokens: string[] }> {
  return {
    name: "get_accounts",
    description: "Get user accounts filtered by scope.",
    inputSchema,
    run: (input) => getAccounts(input, deps),
  };
}
