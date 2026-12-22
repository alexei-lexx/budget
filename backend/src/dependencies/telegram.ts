import { HttpTelegramApiClient } from "../providers/http-telegram-api-client";
import { LambdaBackgroundJobDispatcher } from "../providers/lambda-background-job-dispatcher";
import { ProcessTelegramMessageServiceImpl } from "../services/process-telegram-message-service";
import { TelegramBotServiceImpl } from "../services/telegram-bot-service";
import {
  createAsyncSingleton,
  createSingleton,
} from "../utils/dependency-injection";
import { requireEnv } from "../utils/require-env";
import { resolveAssistantChatService } from "./ai";
import { resolveLogger } from "./logger";
import { resolveTelegramBotRepository } from "./repositories";

const resolveBackgroundJobDispatcher = createSingleton(() =>
  process.env["BACKGROUND_JOB_FUNCTION_NAME"]
    ? new LambdaBackgroundJobDispatcher(
        process.env["BACKGROUND_JOB_FUNCTION_NAME"],
      )
    : {
        dispatch: async (job: unknown) =>
          resolveLogger().info("[dev] background job skipped:", job),
      },
);
const resolveTelegramApiClient = createSingleton(
  () => new HttpTelegramApiClient({ logger: resolveLogger() }),
);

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
