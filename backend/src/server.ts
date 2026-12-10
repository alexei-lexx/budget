import { readFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import { ApolloServer } from "@apollo/server";
import {
  ApolloServerErrorCode,
  unwrapResolverError,
} from "@apollo/server/errors";
import { GraphQLError } from "graphql";
import {
  resolveAccountRepository,
  resolveAccountService,
  resolveAssistantChatService,
  resolveByCategoryReportService,
  resolveCategoryRepository,
  resolveCategoryService,
  resolveCreateTransactionFromTextService,
  resolveCurrencyService,
  resolveExpenseTrendService,
  resolveJwtAuthService,
  resolveLogger,
  resolveTelegramBotService,
  resolveTransactionService,
  resolveTransferService,
  resolveTrendPresetService,
  resolveUserRepository,
  resolveUserService,
} from "./dependencies";
import { GraphQLContext } from "./graphql/context";
import { createAccountLoader } from "./graphql/dataloaders/account-loader";
import { createCategoryLoader } from "./graphql/dataloaders/category-loader";
import { resolvers } from "./graphql/resolvers";
import { getAuthenticatedUser } from "./graphql/resolvers/shared";
import { isUserFacingError } from "./services/user-facing-error";
import { InvalidDateStringError } from "./types/date-string";
import { InvalidDateTimeStringError } from "./types/date-time-string";

const currentDir = dirname(fileURLToPath(import.meta.url));

const typeDefs = readFileSync(join(currentDir, "graphql/schema.graphql"), {
  encoding: "utf-8",
});

export const server = new ApolloServer<GraphQLContext>({
  typeDefs,
  resolvers,
  introspection: process.env["NODE_ENV"] === "development", // Enable introspection for development
  formatError: (formattedError, error) => {
    const original = unwrapResolverError(error);

    // Already an intentional GraphQLError (auth checks, inline validation) — pass through as-is
    if (original instanceof GraphQLError) {
      return formattedError;
    }

    // User-facing: safe to show this error's message to the client
    if (isUserFacingError(original)) {
      // Malformed input the user can correct
      if (
        original instanceof InvalidDateStringError ||
        original instanceof InvalidDateTimeStringError
      ) {
        return {
          ...formattedError,
          message: original.message,
          extensions: { code: ApolloServerErrorCode.BAD_USER_INPUT },
        };
      }

      // Business rule violation the user needs to act on
      return {
        ...formattedError,
        message: original.message,
        extensions: { code: ApolloServerErrorCode.BAD_REQUEST },
      };
    }

    // Internal: log full details for debugging, hide from client
    resolveLogger().error(
      `GraphQL error at ${formattedError.path?.join(".")}:`,
      original,
    );

    return {
      ...formattedError,
      message: "Internal server error",
      extensions: { code: ApolloServerErrorCode.INTERNAL_SERVER_ERROR },
    };
  },
});

/**
 * Create GraphQL context with JWT authentication
 * Extracts and verifies JWT token from Authorization header
 */
export async function createContext(req: {
  headers: Record<string, string | string[] | undefined>;
}): Promise<GraphQLContext> {
  const authHeader = req.headers["authorization"];
  // Handle both string and string[] types from different contexts
  const authHeaderString = Array.isArray(authHeader)
    ? authHeader[0]
    : authHeader;

  const jwtAuthService = resolveJwtAuthService();
  const auth = await jwtAuthService.getAuthContext(authHeaderString);

  // Build the context first
  const contextWithoutLoaders: Omit<
    GraphQLContext,
    "accountLoader" | "categoryLoader"
  > = {
    // Auth
    auth,

    // Repositories
    userRepository: resolveUserRepository(),

    // CRUD services
    accountService: resolveAccountService(),
    categoryService: resolveCategoryService(),
    currencyService: resolveCurrencyService(),
    transactionService: resolveTransactionService(),
    transferService: resolveTransferService(),
    userService: resolveUserService(),

    // Report services
    byCategoryReportService: resolveByCategoryReportService(),
    expenseTrendService: resolveExpenseTrendService(),
    trendPresetService: resolveTrendPresetService(),

    // AI services
    createTransactionFromTextService:
      await resolveCreateTransactionFromTextService(),
    assistantChatService: await resolveAssistantChatService(),

    // Telegram services
    telegramBotService: resolveTelegramBotService(),
  };

  // Create a function that gets the authenticated internal user ID (lazy evaluation)
  // This is needed because getAuthenticatedUser needs the full context
  const getUserId = async (): Promise<string> => {
    if (!auth.isAuthenticated) {
      return "";
    }
    try {
      const user = await getAuthenticatedUser(
        contextWithoutLoaders as GraphQLContext,
      );
      return user.id;
    } catch {
      return "";
    }
  };

  // Create fresh DataLoaders for this request with lazy user ID resolution
  // Each loader is scoped per-request with proper internal user ID for authorization
  const accountLoader = createAccountLoader({
    accountRepository: resolveAccountRepository(),
    getUserId,
    logger: resolveLogger(),
  });
  const categoryLoader = createCategoryLoader({
    categoryRepository: resolveCategoryRepository(),
    getUserId,
    logger: resolveLogger(),
  });

  return {
    ...contextWithoutLoaders,
    accountLoader,
    categoryLoader,
  };
}
