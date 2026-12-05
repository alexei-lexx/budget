import { Result } from "effect";
import { QueryByCategoryReportArgs } from "../../__generated__/resolvers-types";
import { BadRequestGraphQLError } from "../bad-request-graphql-error";
import { GraphQLContext } from "../context";

import { getAuthenticatedUser } from "./shared";

export const reportResolvers = {
  Query: {
    byCategoryReport: async (
      _parent: unknown,
      args: QueryByCategoryReportArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);

      const result = await context.byCategoryReportService.call(
        user.id,
        args.year,
        args.month ?? undefined,
        args.type,
      );

      return Result.getOrThrowWith(
        result,
        (error) => new BadRequestGraphQLError(error),
      );
    },
  },
};
