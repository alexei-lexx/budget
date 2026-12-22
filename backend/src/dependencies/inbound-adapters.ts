import { JwtAuthService } from "../auth/jwt-auth";
import { createContext } from "../graphql/create-context";
import { createApolloServer } from "../graphql/server";
import { createJobRouter } from "../job-router/job-router";
import { createAuthenticatedMcpServer } from "../mcp/server";
import {
  createAsyncSingleton,
  createSingleton,
} from "../utils/dependency-injection";
import { requireEnv } from "../utils/require-env";
import { createTelegramWebhook } from "../webhooks/telegram";
import {
  resolveAssistantChatService,
  resolveCreateTransactionFromTextService,
} from "./ai";
import { resolveLogger } from "./logger";
import {
  resolveAccountService,
  resolveAggregateTransactionsService,
  resolveByCategoryReportService,
  resolveCategoryService,
  resolveCurrencyService,
  resolveExpenseTrendService,
  resolveTransactionService,
  resolveTransferService,
  resolveTrendPresetService,
  resolveUserService,
} from "./services";
import {
  resolveProcessTelegramMessageService,
  resolveTelegramBotService,
} from "./telegram";

export const resolveApolloServer = createSingleton(() =>
  createApolloServer(resolveLogger()),
);

export const resolveGraphQLContextFactory = createSingleton(
  () =>
    async (req: { headers: Record<string, string | string[] | undefined> }) =>
      createContext(req, {
        accountService: resolveAccountService(),
        assistantChatService: await resolveAssistantChatService(),
        byCategoryReportService: resolveByCategoryReportService(),
        categoryService: resolveCategoryService(),
        createTransactionFromTextService:
          await resolveCreateTransactionFromTextService(),
        currencyService: resolveCurrencyService(),
        expenseTrendService: resolveExpenseTrendService(),
        jwtAuthService: resolveJwtAuthService(),
        logger: resolveLogger(),
        telegramBotService: resolveTelegramBotService(),
        transactionService: resolveTransactionService(),
        transferService: resolveTransferService(),
        trendPresetService: resolveTrendPresetService(),
        userService: resolveUserService(),
      }),
);

export const resolveMcpServerFactory = createSingleton(
  () => (token: string | null) =>
    createAuthenticatedMcpServer(token, {
      accountService: resolveAccountService(),
      aggregateTransactionsService: resolveAggregateTransactionsService(),
      categoryService: resolveCategoryService(),
      logger: resolveLogger(),
      transactionService: resolveTransactionService(),
      userService: resolveUserService(),
    }),
);

export const resolveJobRouter = createAsyncSingleton(async () =>
  createJobRouter(
    await resolveProcessTelegramMessageService(),
    resolveLogger(),
  ),
);

export const resolveTelegramWebhook = createSingleton(() =>
  createTelegramWebhook(resolveTelegramBotService(), resolveLogger()),
);

export const resolveJwtAuthService = createSingleton(
  () =>
    new JwtAuthService({
      issuer: requireEnv("AUTH_ISSUER"),
      audience: process.env["AUTH_AUDIENCE"] || undefined,
      clientId: process.env["AUTH_CLIENT_ID"] || undefined,
      claimNamespace: requireEnv("AUTH_CLAIM_NAMESPACE"),
      logger: resolveLogger(),
    }),
);
