import { toDateString } from "../../types/date-string";
import { toId } from "../../types/id";
import {
  MutationCreateTrendPresetArgs,
  MutationDeleteTrendPresetArgs,
  QueryExpenseTrendArgs,
} from "../__generated__/resolvers-types";
import { GraphQLContext } from "../context";

import { getAuthenticatedUser, getOrThrowBadRequest } from "./shared";

export const trendsResolvers = {
  Query: {
    expenseTrend: async (
      _parent: unknown,
      args: QueryExpenseTrendArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);

      const result = await context.expenseTrendService.call({
        userId: user.id,
        periodUnit: args.input.periodUnit,
        lookback: args.input.lookback,
        currency: args.input.currency,
        today: toDateString(args.input.today),
        categoryIds: args.input.categoryIds?.map(toId),
        includeUncategorized: args.input.includeUncategorized || undefined,
      });

      return getOrThrowBadRequest(result);
    },
    trendPresets: async (
      _parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);

      const result = await context.trendPresetService.findMany(user.id);

      return getOrThrowBadRequest(result);
    },
  },
  Mutation: {
    createTrendPreset: async (
      _parent: unknown,
      args: MutationCreateTrendPresetArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);

      const result = await context.trendPresetService.create(user.id, {
        periodUnit: args.input.periodUnit,
        lookback: args.input.lookback,
        currency: args.input.currency,
        categoryIds: args.input.categoryIds?.map(toId),
        includeUncategorized: args.input.includeUncategorized || undefined,
      });

      return getOrThrowBadRequest(result);
    },
    deleteTrendPreset: async (
      _parent: unknown,
      args: MutationDeleteTrendPresetArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);

      const result = await context.trendPresetService.delete(
        user.id,
        toId(args.id),
      );

      getOrThrowBadRequest(result);

      return undefined;
    },
  },
};
