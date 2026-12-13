import { JwtAuthService } from "../auth/jwt-auth";
import { AccountRepository } from "../ports/account-repository";
import { CategoryRepository } from "../ports/category-repository";
import { Logger } from "../ports/logger";
import { GraphQLContext } from "./context";
import { createAccountLoader } from "./dataloaders/account-loader";
import { createCategoryLoader } from "./dataloaders/category-loader";
import { getAuthenticatedUser } from "./resolvers/shared";

type ContextDependencies = Omit<
  GraphQLContext,
  "auth" | "accountLoader" | "categoryLoader"
> & {
  accountRepository: AccountRepository;
  categoryRepository: CategoryRepository;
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
    accountRepository,
    categoryRepository,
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
    ...restDeps,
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
    accountRepository,
    getUserId,
    logger,
  });
  const categoryLoader = createCategoryLoader({
    categoryRepository,
    getUserId,
    logger,
  });

  return {
    ...contextWithoutLoaders,
    accountLoader,
    categoryLoader,
  };
}
