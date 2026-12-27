import { createTool } from "@mastra/core/tools";
import { Result } from "effect";
import { z } from "zod";
import { accountDtoSchema, toAccountDto } from "../../agent-dtos/account-dto";
import { toToolOutput, toolOutputSchema } from "../../agent-dtos/tool-output";
import { AccountService } from "../../ports/services/account-service";
import { ENTITY_SCOPES } from "../../types/entity-scope";
import { requestContextSchema } from "./request-context";

const inputSchema = z.object({
  scope: z
    .enum(ENTITY_SCOPES)
    .describe(
      "Which accounts to retrieve: active (non-archived) only, archived only, all (both active and archived)",
    ),
});

const outputSchema = toolOutputSchema(z.array(accountDtoSchema));

export const createGetAccountsTool = (accountService: AccountService) =>
  createTool({
    id: "get_accounts",
    description: "Get user accounts filtered by scope.",
    inputSchema,
    outputSchema,
    requestContextSchema,
    execute: async ({ scope }, { requestContext }) => {
      const result = await accountService.findMany(
        requestContext.get("userId"),
        scope,
      );

      return toToolOutput(
        Result.map(result, (accounts) => accounts.map(toAccountDto)),
      );
    },
  });
