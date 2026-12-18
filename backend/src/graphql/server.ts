import { ApolloServer } from "@apollo/server";
import {
  ApolloServerErrorCode,
  unwrapResolverError,
} from "@apollo/server/errors";
import { GraphQLError, GraphQLFormattedError } from "graphql";
import { Logger } from "../ports/providers/logger";
import { isBadInputError } from "../utils/is-bad-input-error";
import { GraphQLContext } from "./context";
import { resolvers } from "./resolvers";
import { readTypeDefs } from "./schema";

export function createApolloServer(logger: Logger) {
  return new ApolloServer<GraphQLContext>({
    typeDefs: readTypeDefs(),
    resolvers,
    introspection: process.env["NODE_ENV"] === "development", // Enable introspection for development
    formatError: (formattedError, error) =>
      formatGraphQLError({ formattedError, error, logger }),
  });
}

export function formatGraphQLError({
  formattedError,
  error,
  logger,
}: {
  formattedError: GraphQLFormattedError;
  error: unknown;
  logger: Logger;
}): GraphQLFormattedError {
  const original = unwrapResolverError(error);

  // Already an intentional GraphQLError (auth checks, inline validation) — pass through as-is
  if (original instanceof GraphQLError) {
    return formattedError;
  }

  // Malformed input the user can correct
  if (isBadInputError(original)) {
    return {
      ...formattedError,
      message: original.message,
      extensions: { code: ApolloServerErrorCode.BAD_USER_INPUT },
    };
  }

  // Internal: log full details for debugging, hide from client
  logger.error(`GraphQL error at ${formattedError.path?.join(".")}:`, original);

  return {
    ...formattedError,
    message: "Internal server error",
    extensions: { code: ApolloServerErrorCode.INTERNAL_SERVER_ERROR },
  };
}
