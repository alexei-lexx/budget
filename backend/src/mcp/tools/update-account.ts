import { Result } from "effect";
import { z } from "zod";
import { AccountDto, toAccountDto } from "../../agent-dtos/account-dto";
import { UpdateAccountInput } from "../../models/account";
import { AccountService } from "../../ports/services/account-service";
import { Id, toId } from "../../types/id";
import { buildGuideTokensField, verifyGuideTokens } from "./guides";
import { Tool } from "./tool";

const requiredGuides = ["basics"] as const;

export async function updateAccount(
  {
    id,
    name,
    currency,
    guideTokens,
  }: {
    id: Id;
    name?: string;
    currency?: string;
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

  const input: UpdateAccountInput = {
    ...(name !== undefined && { name }),
    ...(currency !== undefined && { currency }),
  };

  const result = await accountService.update({ id, userId, input });

  return Result.map(result, toAccountDto);
}

const inputSchema = z.object({
  id: z.uuid().transform(toId).describe("Account ID to update"),
  name: z.string().optional().describe("New account name"),
  currency: z
    .string()
    .optional()
    .describe("New account currency — any ISO 4217 code (e.g. USD, EUR, GBP)."),
  guideTokens: buildGuideTokensField(requiredGuides),
});

const description = `
Update an existing account's name and/or currency.

- Only the supplied fields are changed
- Fails if an active (non-archived) account with the same name already exists
- Fails if changing currency on an account that already has transactions
- Changing an account's initial balance is not supported by this tool
`.trim();

export function createUpdateAccountTool(deps: {
  accountService: AccountService;
  userId: Id;
}): Tool<{
  id: Id;
  name?: string;
  currency?: string;
  guideTokens: string[];
}> {
  return {
    name: "update_account",
    description,
    inputSchema,
    run: (input) => updateAccount(input, deps),
  };
}
