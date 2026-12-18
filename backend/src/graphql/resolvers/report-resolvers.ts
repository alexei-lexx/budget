import { QueryByCategoryReportArgs } from "../__generated__/resolvers-types";
import { GraphQLContext } from "../context";

import { getAuthenticatedUser, getOrThrowBadRequest } from "./shared";

export const reportResolvers = {
  Query: {
    byCategoryReport: async (
      _parent: unknown,
      args: QueryByCategoryReportArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);

      const result = await context.byCategoryReportService.call({
        userId: user.id,
        year: args.year,
        month: args.month ?? undefined,
        type: args.type,
      });

      return getOrThrowBadRequest(result);
    },
  },
};
