import { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { UserRepository } from "../ports/repositories/user-repository";
import { DynAccountRepository } from "../repositories/dyn-account-repository";
import { DynAtomicWriter } from "../repositories/dyn-atomic-writer";
import { DynCategoryRepository } from "../repositories/dyn-category-repository";
import { DynChatMessageRepository } from "../repositories/dyn-chat-message-repository";
import { DynTelegramBotRepository } from "../repositories/dyn-telegram-bot-repository";
import { DynTransactionRepository } from "../repositories/dyn-transaction-repository";
import { DynTrendPresetRepository } from "../repositories/dyn-trend-preset-repository";
import { DynUserRepository } from "../repositories/dyn-user-repository";
import { createSingleton } from "../utils/dependency-injection";
import { createDynamoDBClient } from "../utils/dynamodb-client";
import { requireEnv } from "../utils/require-env";
import { resolveLogger } from "./logger";

const resolveDynDocumentClient = createSingleton(() =>
  DynamoDBDocumentClient.from(createDynamoDBClient()),
);

export const resolveAtomicWriter = createSingleton(
  () =>
    new DynAtomicWriter({
      accountsTableName: requireEnv("ACCOUNTS_TABLE_NAME"),
      documentClient: resolveDynDocumentClient(),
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

export const resolveTelegramBotRepository = createSingleton(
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
