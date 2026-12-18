import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import * as aws from "@langchain/aws";
import * as openai from "@langchain/openai";
import { initChatModel } from "langchain";
import { registerProviderForBundling } from "langchain/chat_models/universal";
import { JwtAuthService } from "../auth/jwt-auth";
import { createContext } from "../graphql/create-context";
import { createApolloServer } from "../graphql/server";
import { createJobRouter } from "../job-router/job-router";
import { createAssistantAgent } from "../langchain/agents/assistant-agent";
import { createCreateTransactionAgent } from "../langchain/agents/create-transaction-agent";
import { LangChainAgent } from "../langchain/langchain-agent";
import {
  DEFAULT_LANGCHAIN_MAX_TOKENS,
  DEFAULT_LANGCHAIN_MODEL_ID,
  DEFAULT_LANGCHAIN_TEMPERATURE,
  DEFAULT_LANGCHAIN_TIMEOUT,
} from "../langchain/settings";
import { createAuthenticatedMcpServer } from "../mcp/server";
import {
  DEFAULT_CHAT_HISTORY_MAX_MESSAGES,
  DEFAULT_CHAT_MESSAGE_TTL_SECONDS,
} from "../models/chat-message";
import { UserRepository } from "../ports/repositories/user-repository";
import { ConsoleLogger } from "../providers/console-logger";
import { HttpTelegramApiClient } from "../providers/http-telegram-api-client";
import { LambdaBackgroundJobDispatcher } from "../providers/lambda-background-job-dispatcher";
import { DynAccountRepository } from "../repositories/dyn-account-repository";
import { DynAtomicWriter } from "../repositories/dyn-atomic-writer";
import { DynCategoryRepository } from "../repositories/dyn-category-repository";
import { DynChatMessageRepository } from "../repositories/dyn-chat-message-repository";
import { DynTelegramBotRepository } from "../repositories/dyn-telegram-bot-repository";
import { DynTransactionRepository } from "../repositories/dyn-transaction-repository";
import { DynTrendPresetRepository } from "../repositories/dyn-trend-preset-repository";
import { DynUserRepository } from "../repositories/dyn-user-repository";
import { AccountServiceImpl } from "../services/account-service";
import { AggregateTransactionsServiceImpl } from "../services/aggregate-transactions-service";
import { AssistantChatServiceImpl } from "../services/assistant-chat-service";
import { AssistantServiceImpl } from "../services/assistant-service";
import { ByCategoryReportServiceImpl } from "../services/by-category-report-service";
import { CategoryServiceImpl } from "../services/category-service";
import { CreateTransactionFromTextServiceImpl } from "../services/create-transaction-from-text-service";
import { CurrencyServiceImpl } from "../services/currency-service";
import { ExpenseTrendServiceImpl } from "../services/expense-trend-service";
import { ProcessTelegramMessageServiceImpl } from "../services/process-telegram-message-service";
import { TelegramBotServiceImpl } from "../services/telegram-bot-service";
import { TransactionServiceImpl } from "../services/transaction-service";
import { TransferServiceImpl } from "../services/transfer-service";
import { TrendPresetServiceImpl } from "../services/trend-preset-service";
import { UserServiceImpl } from "../services/user-service";
import {
  createAsyncSingleton,
  createSingleton,
} from "../utils/dependency-injection";
import { createDynamoDBClient } from "../utils/dynamodb-client";
import {
  requireEnv,
  requireFloatEnv,
  requireIntEnv,
} from "../utils/require-env";
import { createTelegramWebhook } from "../webhooks/telegram";

registerProviderForBundling("bedrock", aws);
registerProviderForBundling("openai", openai);

// Logging
export const resolveLogger = createSingleton(() => new ConsoleLogger());

// Apollo GraphQL
export const resolveApolloServer = createSingleton(() =>
  createApolloServer(resolveLogger()),
);

export const resolveGraphQLContextFactory = createSingleton(
  () =>
    async (req: { headers: Record<string, string | string[] | undefined> }) =>
      createContext(req, {
        accountRepository: resolveAccountRepository(),
        accountService: resolveAccountService(),
        assistantChatService: await resolveAssistantChatService(),
        byCategoryReportService: resolveByCategoryReportService(),
        categoryRepository: resolveCategoryRepository(),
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
        userRepository: resolveUserRepository(),
        userService: resolveUserService(),
      }),
);

// MCP
export const resolveMcpServerFactory = createSingleton(
  () => (token: string | null) =>
    createAuthenticatedMcpServer(token, {
      accountService: resolveAccountService(),
      aggregateTransactionsService: resolveAggregateTransactionsService(),
      categoryService: resolveCategoryService(),
      logger: resolveLogger(),
      transactionRepository: resolveTransactionRepository(),
      transactionService: resolveTransactionService(),
      userRepository: resolveUserRepository(),
    }),
);

// Background jobs
export const resolveJobRouter = createAsyncSingleton(async () =>
  createJobRouter({
    logger: resolveLogger(),
    processTelegramMessageService: await resolveProcessTelegramMessageService(),
  }),
);

// Telegram webhook
export const resolveTelegramWebhook = createSingleton(() =>
  createTelegramWebhook({
    logger: resolveLogger(),
    telegramBotService: resolveTelegramBotService(),
  }),
);

// Auth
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

// Repositories
const resolveDynDocumentClient = createSingleton(() =>
  DynamoDBDocumentClient.from(createDynamoDBClient()),
);

export const resolveAtomicWriter = createSingleton(
  () =>
    new DynAtomicWriter({
      accountsTableName: requireEnv("ACCOUNTS_TABLE_NAME"),
      logger: resolveLogger(),
      transactionsTableName: requireEnv("TRANSACTIONS_TABLE_NAME"),
    }),
);
export const resolveAccountRepository = createSingleton(
  () =>
    new DynAccountRepository({
      documentClient: resolveDynDocumentClient(),
      logger: resolveLogger(),
      tableName: requireEnv("ACCOUNTS_TABLE_NAME"),
    }),
);
export const resolveCategoryRepository = createSingleton(
  () =>
    new DynCategoryRepository({
      documentClient: resolveDynDocumentClient(),
      logger: resolveLogger(),
      tableName: requireEnv("CATEGORIES_TABLE_NAME"),
    }),
);
export const resolveChatMessageRepository = createSingleton(
  () =>
    new DynChatMessageRepository({
      documentClient: resolveDynDocumentClient(),
      logger: resolveLogger(),
      tableName: requireEnv("CHAT_MESSAGES_TABLE_NAME"),
    }),
);

const resolveTelegramBotRepository = createSingleton(
  () =>
    new DynTelegramBotRepository({
      documentClient: resolveDynDocumentClient(),
      logger: resolveLogger(),
      tableName: requireEnv("TELEGRAM_BOTS_TABLE_NAME"),
    }),
);
export const resolveTransactionRepository = createSingleton(
  () =>
    new DynTransactionRepository({
      documentClient: resolveDynDocumentClient(),
      logger: resolveLogger(),
      tableName: requireEnv("TRANSACTIONS_TABLE_NAME"),
    }),
);
export const resolveTrendPresetRepository = createSingleton(
  () =>
    new DynTrendPresetRepository({
      documentClient: resolveDynDocumentClient(),
      logger: resolveLogger(),
      tableName: requireEnv("TREND_PRESETS_TABLE_NAME"),
    }),
);
export const resolveUserRepository = createSingleton(
  (): UserRepository =>
    new DynUserRepository({
      documentClient: resolveDynDocumentClient(),
      logger: resolveLogger(),
      tableName: requireEnv("USERS_TABLE_NAME"),
    }),
);

// CRUD services
export const resolveAccountService = createSingleton(
  () =>
    new AccountServiceImpl(
      resolveAccountRepository(),
      resolveTransactionRepository(),
    ),
);
export const resolveCategoryService = createSingleton(
  () =>
    new CategoryServiceImpl(
      resolveCategoryRepository(),
      resolveTransactionRepository(),
    ),
);
export const resolveCurrencyService = createSingleton(
  () => new CurrencyServiceImpl(resolveAccountRepository()),
);
export const resolveTransactionService = createSingleton(
  () =>
    new TransactionServiceImpl({
      accountRepository: resolveAccountRepository(),
      categoryRepository: resolveCategoryRepository(),
      transactionRepository: resolveTransactionRepository(),
      atomicWriter: resolveAtomicWriter(),
    }),
);
export const resolveTransferService = createSingleton(
  () =>
    new TransferServiceImpl({
      accountRepository: resolveAccountRepository(),
      transactionRepository: resolveTransactionRepository(),
      atomicWriter: resolveAtomicWriter(),
    }),
);
export const resolveUserService = createSingleton(
  () => new UserServiceImpl(resolveUserRepository()),
);

// Report services
export const resolveAggregateTransactionsService = createSingleton(
  () =>
    new AggregateTransactionsServiceImpl(
      resolveTransactionRepository(),
      resolveCategoryRepository(),
    ),
);
export const resolveByCategoryReportService = createSingleton(
  () =>
    new ByCategoryReportServiceImpl(
      resolveTransactionRepository(),
      resolveCategoryRepository(),
    ),
);
export const resolveExpenseTrendService = createSingleton(
  () =>
    new ExpenseTrendServiceImpl(
      resolveTransactionRepository(),
      resolveCategoryRepository(),
    ),
);
export const resolveTrendPresetService = createSingleton(
  () => new TrendPresetServiceImpl(resolveTrendPresetRepository()),
);

// Providers
const resolveBackgroundJobDispatcher = createSingleton(() =>
  process.env["BACKGROUND_JOB_FUNCTION_NAME"]
    ? new LambdaBackgroundJobDispatcher()
    : {
        dispatch: async (job: unknown) =>
          resolveLogger().info("[dev] background job skipped:", job),
      },
);
const resolveTelegramApiClient = createSingleton(
  () => new HttpTelegramApiClient({ logger: resolveLogger() }),
);

// AI infrastructure
export const createChatModel = async (
  modelId = requireEnv("LANGCHAIN_MODEL_ID", DEFAULT_LANGCHAIN_MODEL_ID),
) => {
  const maxTokens = requireIntEnv(
    "LANGCHAIN_MAX_TOKENS",
    DEFAULT_LANGCHAIN_MAX_TOKENS,
  );
  const timeoutSeconds = requireIntEnv(
    "LANGCHAIN_TIMEOUT",
    DEFAULT_LANGCHAIN_TIMEOUT,
  );

  // OpenAI models need different options:
  // - Reasoning models reject temperature, so LANGCHAIN_TEMPERATURE is ignored
  // - ChatOpenAI reads timeout in milliseconds, not seconds
  // - Only the Responses API allows tool calls with reasoning
  // - zdrEnabled sends store: false, so OpenAI does not store user data
  // - Encrypted reasoning keeps the reasoning between agent steps
  // - Reasoning summary makes the reasoning readable in traces
  const options = modelId.startsWith("openai:")
    ? {
        maxTokens,
        timeout: timeoutSeconds * 1000,
        useResponsesApi: true,
        zdrEnabled: true,
        reasoning: { summary: "auto" },
        modelKwargs: { include: ["reasoning.encrypted_content"] },
      }
    : {
        maxTokens,
        temperature: requireFloatEnv(
          "LANGCHAIN_TEMPERATURE",
          DEFAULT_LANGCHAIN_TEMPERATURE,
        ),
        timeout: timeoutSeconds,
      };

  return await initChatModel(modelId, options);
};

const resolveChatModel = createAsyncSingleton(() => createChatModel());

// AI agents
export const resolveAssistantAgent = createAsyncSingleton(
  async () =>
    new LangChainAgent(
      createAssistantAgent({
        model: await resolveChatModel(),
        accountService: resolveAccountService(),
        aggregateTransactionsService: resolveAggregateTransactionsService(),
        categoryService: resolveCategoryService(),
        logger: resolveLogger(),
        transactionRepository: resolveTransactionRepository(),
        transactionService: resolveTransactionService(),
      }),
    ),
);
export const resolveCreateTransactionAgent = createAsyncSingleton(
  async () =>
    new LangChainAgent(
      createCreateTransactionAgent({
        model: await resolveChatModel(),
        accountService: resolveAccountService(),
        aggregateTransactionsService: resolveAggregateTransactionsService(),
        categoryService: resolveCategoryService(),
        logger: resolveLogger(),
        transactionRepository: resolveTransactionRepository(),
        transactionService: resolveTransactionService(),
      }),
    ),
);

// AI services
export const resolveCreateTransactionFromTextService = createAsyncSingleton(
  async () =>
    new CreateTransactionFromTextServiceImpl({
      createTransactionAgent: await resolveCreateTransactionAgent(),
      logger: resolveLogger(),
      transactionService: resolveTransactionService(),
    }),
);
export const resolveAssistantService = createAsyncSingleton(
  async () => new AssistantServiceImpl(await resolveAssistantAgent()),
);
export const resolveAssistantChatService = createAsyncSingleton(
  async () =>
    new AssistantChatServiceImpl({
      chatMessageRepository: resolveChatMessageRepository(),
      assistantService: await resolveAssistantService(),
      maxMessages: requireIntEnv(
        "CHAT_HISTORY_MAX_MESSAGES",
        DEFAULT_CHAT_HISTORY_MAX_MESSAGES,
      ),
      ttlSeconds: requireIntEnv(
        "CHAT_MESSAGE_TTL_SECONDS",
        DEFAULT_CHAT_MESSAGE_TTL_SECONDS,
      ),
    }),
);

// Telegram
export const resolveProcessTelegramMessageService = createAsyncSingleton(
  async () =>
    new ProcessTelegramMessageServiceImpl({
      assistantChatService: await resolveAssistantChatService(),
      logger: resolveLogger(),
      telegramApiClient: resolveTelegramApiClient(),
      telegramBotRepository: resolveTelegramBotRepository(),
    }),
);
export const resolveTelegramBotService = createSingleton(
  () =>
    new TelegramBotServiceImpl({
      apiBaseUrl: requireEnv("API_BASE_URL"),
      backgroundJobDispatcher: resolveBackgroundJobDispatcher(),
      logger: resolveLogger(),
      telegramApiClient: resolveTelegramApiClient(),
      telegramBotRepository: resolveTelegramBotRepository(),
    }),
);
