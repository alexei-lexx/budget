import { Result } from "effect";
import { MutationCreateTransactionFromTextArgs } from "../../__generated__/resolvers-types";
import { GraphQLContext } from "../context";

import { getAuthenticatedUser } from "./shared";

export const createTransactionFromTextResolvers = {
  Mutation: {
    createTransactionFromText: async (
      _parent: unknown,
      args: MutationCreateTransactionFromTextArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.createTransactionFromTextService.call({
        userId: user.id,
        text: args.input.text,
        isVoiceInput: args.input.isVoiceInput ?? false,
      });

      if (Result.isFailure(result)) {
        return {
          __typename: "CreateTransactionFromTextFailure" as const,
          message: result.failure.message,
          agentTrace: result.failure.agentTrace,
        };
      }

      return {
        __typename: "CreateTransactionFromTextSuccess" as const,
        transaction: result.success.transaction,
        agentTrace: result.success.agentTrace,
      };
    },
  },
};
