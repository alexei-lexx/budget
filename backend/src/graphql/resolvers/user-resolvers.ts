import { User } from "../../models/user";
import { SUPPORTED_INTERFACE_LANGUAGES } from "../../types/language";
import { MutationUpdateUserSettingsArgs } from "../__generated__/resolvers-types";
import { GraphQLContext } from "../context";
import {
  getAuthenticatedUser,
  getOrThrowBadRequest,
  requireAuthentication,
} from "./shared";

/**
 * Helper function for ensureUser mutation that creates user if needed
 */
async function ensureAuthenticatedUser(context: GraphQLContext): Promise<User> {
  const authUser = requireAuthentication(context);
  const result = await context.userService.findOrCreateByEmail(authUser.email);

  return getOrThrowBadRequest(result);
}

export const userResolvers = {
  Query: {
    supportedInterfaceLanguages: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      await getAuthenticatedUser(context);
      return [...SUPPORTED_INTERFACE_LANGUAGES];
    },
    userSettings: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.userService.getSettings(user.id);

      return getOrThrowBadRequest(result);
    },
  },
  Mutation: {
    ensureUser: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      const user = await ensureAuthenticatedUser(context);
      return user;
    },

    updateUserSettings: async (
      _parent: unknown,
      args: MutationUpdateUserSettingsArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.userService.updateSettings({
        userId: user.id,
        voiceInputLanguage: args.input.voiceInputLanguage ?? undefined,
        interfaceLanguage: args.input.interfaceLanguage ?? undefined,
        transactionPatternsLimit:
          args.input.transactionPatternsLimit ?? undefined,
      });

      return getOrThrowBadRequest(result);
    },

    regenerateMcpToken: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.userService.regenerateMcpToken(user.id);

      return getOrThrowBadRequest(result);
    },
  },
};
