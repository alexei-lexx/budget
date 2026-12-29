import { createTool } from "@mastra/core/tools";
import { Result } from "effect";
import { z } from "zod";
import { accountDtoSchema, toAccountDto } from "../../agent-dtos/account-dto";
import { toToolOutput, toolOutputSchema } from "../../agent-dtos/tool-output";
import { UpdateAccountInput as UpdateAccountServiceInput } from "../../models/account";
import { AccountService } from "../../ports/services/account-service";
import { toId } from "../../types/id";
import { requestContextSchema } from "./request-context";

const inputSchema = z
  .object({
    id: z.uuid().transform(toId).describe("Account ID to update"),
    name: z.string().optional().describe("New account name"),
    currency: z
      .string()
      .optional()
      .describe(
        "New account currency — any ISO 4217 code (e.g. USD, EUR, GBP).",
      ),
  })
  .strict();

export type UpdateAccountInput = z.infer<typeof inputSchema>;

const outputSchema = toolOutputSchema(accountDtoSchema);

const description = `
Update an existing account's name and/or currency.

Before calling, check the user's existing active (non-archived) accounts
to resolve the account id (never guess it or accept it from user input).
If the requested new name is a semantic near-variant of another existing active account
(pluralisation, typo, abbreviation, or synonym)
ask the user to confirm before updating.
Archived accounts are not considered — reusing an archived account's name is not a duplicate.

Changing an account's initial balance is not supported.
`.trim();

export const createUpdateAccountTool = ({
  accountService,
}: {
  accountService: AccountService;
}) =>
  createTool({
    id: "update_account",
    description,
    inputSchema,
    outputSchema,
    requestContextSchema,
    execute: async (input, { requestContext }) => {
      const serviceInput: UpdateAccountServiceInput = {
        ...(input.name !== undefined && { name: input.name }),
        ...(input.currency !== undefined && { currency: input.currency }),
      };

      const result = await accountService.update({
        id: input.id,
        userId: requestContext.get("userId"),
        input: serviceInput,
      });

      return toToolOutput(Result.map(result, toAccountDto));
    },
  });
