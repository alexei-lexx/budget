import { ApolloServerErrorCode } from "@apollo/server/errors";
import {
  handlers,
  startServerAndCreateLambdaHandler,
} from "@as-integrations/aws-lambda";
import { GraphQLError } from "graphql";
import {
  resolveApolloServer,
  resolveGraphQLContextFactory,
} from "../../dependencies/inbound-adapters";
import { resolveLogger } from "../../dependencies/logger";

export const apolloHandler = startServerAndCreateLambdaHandler(
  resolveApolloServer(),
  handlers.createAPIGatewayProxyEventV2RequestHandler(),
  {
    context: async ({ event }) => {
      try {
        return await resolveGraphQLContextFactory()({
          headers: event.headers || {},
        });
      } catch (error) {
        // Apollo swallows context errors into GraphQL responses without logging them.
        // Log explicitly so they appear in CloudWatch.
        resolveLogger().error("Context creation failed:", error);
        // Apollo sends the message of a non-GraphQLError to the client.
        // Throw a GraphQLError so the client does not see internal details.
        throw new GraphQLError("Internal server error", {
          extensions: { code: ApolloServerErrorCode.INTERNAL_SERVER_ERROR },
        });
      }
    },
  },
);
