import { createTool } from "@mastra/core/tools";
import { Result } from "effect";
import { z } from "zod";
import { accountDtoSchema, toAccountDto } from "../../agent-dtos/account-dto";
import { toToolOutput, toolOutputSchema } from "../../agent-dtos/tool-output";
import { AccountService } from "../../ports/services/account-service";
import { requestContextSchema } from "./request-context";

const inputSchema = z.object({
  name: z.string().describe("Account name"),
  currency: z
    .string()
    .describe("Account currency — any ISO 4217 code (e.g. USD, EUR, GBP)."),
  initialBalance: z
    .number()
    .optional()
    .describe(
      "Initial balance of the account. Omit when the user did not state one; the account will start at zero.",
    ),
});

export type CreateAccountInput = z.infer<typeof inputSchema>;

const outputSchema = toolOutputSchema(
  accountDtoSchema.extend({ initialBalance: z.number() }),
);

const description = `
Create a new account for the user.

Before calling, check the user's existing active (non-archived) accounts.
If the requested name is a semantic near-variant of an existing active one
(pluralisation, typo, abbreviation, or synonym)
ask the user to confirm before creating.
Archived accounts are not considered — reusing an archived account's name is not a duplicate.
`.trim();

export const createCreateAccountTool = ({
  accountService,
}: {
  accountService: AccountService;
}) =>
  createTool({
    id: "create_account",
    description,
    inputSchema,
    outputSchema,
    requestContextSchema,
    execute: async (input, { requestContext }) => {
      const result = await accountService.create({
        userId: requestContext.get("userId"),
        name: input.name,
        currency: input.currency,
        initialBalance: input.initialBalance ?? 0,
      });

      return toToolOutput(
        Result.map(result, (account) => ({
          ...toAccountDto(account),
          initialBalance: account.initialBalance,
        })),
      );
    },
  });
