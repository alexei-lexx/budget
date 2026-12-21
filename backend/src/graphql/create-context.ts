import { JwtAuthService } from "../auth/jwt-auth";
import { Logger } from "../ports/providers/logger";
import { Id } from "../types/id";
import { GraphQLContext } from "./context";
import { createAccountLoader } from "./dataloaders/account-loader";
import { createCategoryLoader } from "./dataloaders/category-loader";
import { getAuthenticatedUser } from "./resolvers/shared";

type ContextDependencies = Omit<
  GraphQLContext,
  "auth" | "accountLoader" | "categoryLoader"
> & {
  jwtAuthService: JwtAuthService;
  logger: Logger;
};

/**
 * Create GraphQL context with JWT authentication
 * Extracts and verifies JWT token from Authorization header
 */
export async function createContext(
  req: {
    headers: Record<string, string | string[] | undefined>;
  },
  deps: ContextDependencies,
): Promise<GraphQLContext> {
  const authHeader = req.headers["authorization"];
  // Handle both string and string[] types from different contexts
  const authHeaderString = Array.isArray(authHeader)
    ? authHeader[0]
    : authHeader;

  const {
    accountService,
    categoryService,
    jwtAuthService,
    logger,
    ...restDeps
  } = deps;
  const auth = await jwtAuthService.getAuthContext(authHeaderString);

  // Build the context first
  const contextWithoutLoaders: Omit<
    GraphQLContext,
    "accountLoader" | "categoryLoader"
  > = {
    auth,
    accountService,
    categoryService,
    ...restDeps,
  };

  // Create a function that gets the authenticated internal user ID (lazy evaluation)
  // This is needed because getAuthenticatedUser needs the full context
  const getUserId = async (): Promise<Id> => {
    const user = await getAuthenticatedUser(
      contextWithoutLoaders as GraphQLContext,
    );
    return user.id;
  };

  // Create fresh DataLoaders for this request with lazy user ID resolution
  // Each loader is scoped per-request with proper internal user ID for authorization
  const accountLoader = createAccountLoader({
    accountService,
    getUserId,
    logger,
  });
  const categoryLoader = createCategoryLoader({
    categoryService,
    getUserId,
    logger,
  });

  return {
    ...contextWithoutLoaders,
    accountLoader,
    categoryLoader,
  };
}
