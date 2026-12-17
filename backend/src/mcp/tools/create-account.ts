import { Result } from "effect";
import { z } from "zod";
import { AccountDto, toAccountDto } from "../../agent-dtos/account-dto";
import { AccountService } from "../../ports/services/account-service";
import { Id } from "../../types/id";
import { buildGuideTokensField, verifyGuideTokens } from "./guides";
import { Tool } from "./tool";

const requiredGuides = ["basics"] as const;

export async function createAccount(
  {
    name,
    currency,
    initialBalance,
    guideTokens,
  }: {
    name: string;
    currency: string;
    initialBalance?: number;
    guideTokens: string[];
  },
  {
    accountService,
    userId,
  }: {
    accountService: AccountService;
    userId: Id;
  },
): Promise<Result.Result<AccountDto & { initialBalance: number }, string>> {
  const verification = verifyGuideTokens({
    guideTokens,
    requiredGuides,
  });
  if (Result.isFailure(verification)) return Result.fail(verification.failure);

  const result = await accountService.create({
    userId,
    name,
    currency,
    initialBalance: initialBalance ?? 0,
  });

  return Result.map(result, (account) => ({
    ...toAccountDto(account),
    initialBalance: account.initialBalance,
  }));
}

const inputSchema = z.object({
  name: z.string().describe("Account name"),
  currency: z
    .string()
    .describe("Account currency — any ISO 4217 code (e.g. USD, EUR, GBP)."),
  initialBalance: z
    .number()
    .optional()
    .describe(
      "Initial balance of the account. Omit to start the account at zero.",
    ),
  guideTokens: buildGuideTokensField(requiredGuides),
});

const description = `
Create a new account for the user.

- Fails if an active (non-archived) account with the same name already exists
- Archived accounts are not considered duplicates
`.trim();

export function createCreateAccountTool(deps: {
  accountService: AccountService;
  userId: Id;
}): Tool<{
  name: string;
  currency: string;
  initialBalance?: number;
  guideTokens: string[];
}> {
  return {
    name: "create_account",
    description,
    inputSchema,
    run: (input) => createAccount(input, deps),
  };
}
