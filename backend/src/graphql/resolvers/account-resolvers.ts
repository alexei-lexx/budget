import { GraphQLError } from "graphql";
import {
  MutationCreateAccountArgs,
  MutationDeleteAccountArgs,
  MutationUpdateAccountArgs,
} from "../__generated__/resolvers-types";
import { GraphQLContext } from "../context";
import { getAuthenticatedUser, getOrThrowBadRequest } from "./shared";

export const accountResolvers = {
  Query: {
    accounts: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.accountService.findMany(user.id, "ACTIVE");

      return getOrThrowBadRequest(result);
    },
    supportedCurrencies: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.currencyService.computeSupportedCurrencies({
        userId: user.id,
      });

      return getOrThrowBadRequest(result);
    },
  },
  Mutation: {
    createAccount: async (
      _parent: unknown,
      args: MutationCreateAccountArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);

      const result = await context.accountService.create({
        userId: user.id,
        name: args.input.name,
        currency: args.input.currency,
        initialBalance: args.input.initialBalance,
      });

      return getOrThrowBadRequest(result);
    },
    updateAccount: async (
      _parent: unknown,
      args: MutationUpdateAccountArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const { id, ...updateData } = args.input;

      const result = await context.accountService.update(id, user.id, {
        ...updateData,
        currency: updateData.currency ?? undefined,
        initialBalance: updateData.initialBalance ?? undefined,
        name: updateData.name ?? undefined,
      });

      return getOrThrowBadRequest(result);
    },
    deleteAccount: async (
      _parent: unknown,
      args: MutationDeleteAccountArgs,
      context: GraphQLContext,
    ) => {
      const { id } = args;

      // Validate input
      if (!id) {
        throw new GraphQLError("Account ID is required");
      }

      const user = await getAuthenticatedUser(context);
      const result = await context.accountService.delete(id, user.id);

      getOrThrowBadRequest(result);

      return undefined;
    },
  },
};
