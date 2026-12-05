import { MutationConnectTelegramBotArgs } from "../../__generated__/resolvers-types";
import { GraphQLContext } from "../context";
import { getAuthenticatedUser, getOrThrowBadRequest } from "./shared";

export const telegramBotResolvers = {
  Query: {
    telegramBot: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.telegramBotService.findOneConnectedByUserId(
        user.id,
      );

      return getOrThrowBadRequest(result) ?? undefined;
    },

    testTelegramBot: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.telegramBotService.test(user.id);

      return getOrThrowBadRequest(result);
    },
  },
  Mutation: {
    connectTelegramBot: async (
      _parent: unknown,
      args: MutationConnectTelegramBotArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.telegramBotService.connect(
        user.id,
        args.token,
      );

      return getOrThrowBadRequest(result);
    },

    disconnectTelegramBot: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.telegramBotService.disconnect(user.id);

      return getOrThrowBadRequest(result);
    },
  },
};
