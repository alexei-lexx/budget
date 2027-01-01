import { RequestContext } from "@mastra/core/request-context";
import { createStep, createWorkflow } from "@mastra/core/workflows";
import { z } from "zod";
import { resolveUserRepository } from "../../dependencies/repositories";
import { AgentContext } from "../../ports/agents/agent";
import { accountDataSchema } from "../../repositories/schemas/account";
import { categoryDataSchema } from "../../repositories/schemas/category";
import { transactionDbItemSchema } from "../../repositories/schemas/transaction";
import { fakeUser } from "../../test-utils/models/user-fakes";
import { dateToDateString, toDateString } from "../../types/date-string";
import { CREATE_TRANSACTION_AGENT_ID } from "../agents/create-transaction-agent";
import { evalOutputSchema } from "./eval-output";
import { seedDatabase } from "./seed-database";
import { restoreUndefined } from "./undefined-marker";

// A case sets only the fields that matter. Fakes fill in the rest.
const accountSchema = accountDataSchema.omit({ userId: true }).partial();
const categorySchema = categoryDataSchema.omit({ userId: true }).partial();
const transactionSchema = transactionDbItemSchema
  .omit({ userId: true, createdAtSortable: true })
  .partial();

const inputWithRestoredUndefinedSchema = z.object({
  message: z.string(),
  isVoiceInput: z.boolean().default(false),
  world: z.object({
    // The real date is the default.
    today: z.iso.date().transform(toDateString).optional(),
    accounts: z.array(accountSchema),
    categories: z.array(categorySchema).optional(),
    transactions: z.array(transactionSchema).optional(),
  }),
});

export type CreateTransactionEvalInput = z.input<
  typeof inputWithRestoredUndefinedSchema
>;

// Mastra cannot save undefined, so the dataset contains { "$undefined": true }.
const inputSchema = z.preprocess(
  restoreUndefined,
  inputWithRestoredUndefinedSchema,
);

const runAgentStep = createStep({
  id: "run-agent",
  description: "Creates a user with the data of the case and runs the agent",
  inputSchema,
  outputSchema: evalOutputSchema,
  execute: async ({ inputData: { world, message, isVoiceInput }, mastra }) => {
    // Cases run at the same time, so each case has its own user.
    const user = fakeUser();
    await resolveUserRepository().create(user);
    await seedDatabase(world, user.id);

    const response = await mastra
      .getAgentById(CREATE_TRANSACTION_AGENT_ID)
      .generate(message, {
        requestContext: new RequestContext<AgentContext>([
          ["isVoiceInput", isVoiceInput],
          ["today", world.today ?? dateToDateString(new Date())],
          ["userId", user.id],
        ]),
      });

    const parts = response.steps.flatMap(({ content }) => content);
    const toolResults = parts.filter((part) => part.type === "tool-result");

    return {
      agentReply: response.text,
      toolCalls: parts
        .filter((part) => part.type === "tool-call")
        .map(({ toolCallId, toolName, input }) => ({
          name: toolName,
          args: input,
          // Contains the error text when the tool fails.
          result: toolResults.find((result) => result.toolCallId === toolCallId)
            ?.output,
        })),
    };
  },
});

export const createTransactionWorkflow = createWorkflow({
  id: "create-transaction-eval",
  description: "Runs one eval case of the create-transaction agent",
  inputSchema,
  outputSchema: evalOutputSchema,
})
  .then(runAgentStep)
  .commit();
