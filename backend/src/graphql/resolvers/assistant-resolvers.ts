import { Result } from "effect";
import { toIdOrUndefined } from "../../types/id";
import { MutationAskAssistantArgs } from "../__generated__/resolvers-types";
import { GraphQLContext } from "../context";
import { getAuthenticatedUser } from "./shared";

export const assistantResolvers = {
  Mutation: {
    askAssistant: async (
      _parent: unknown,
      args: MutationAskAssistantArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);

      const result = await context.assistantChatService.call(user.id, {
        question: args.input.question,
        isVoiceInput: args.input.isVoiceInput ?? undefined,
        sessionId: toIdOrUndefined(args.input.sessionId),
      });

      if (Result.isFailure(result)) {
        return {
          __typename: "AssistantFailure" as const,
          message: result.failure.message,
          agentTrace: result.failure.agentTrace,
          sessionId: result.failure.sessionId,
        };
      }

      return {
        __typename: "AssistantSuccess" as const,
        answer: result.success.answer,
        agentTrace: result.success.agentTrace,
        sessionId: result.success.sessionId,
      };
    },
  },
};
