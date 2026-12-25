import * as aws from "@langchain/aws";
import * as openai from "@langchain/openai";
import { initChatModel } from "langchain";
import { registerProviderForBundling } from "langchain/chat_models/universal";
import { createAssistantAgent } from "../langchain/agents/assistant-agent";
import { createCreateTransactionAgent } from "../langchain/agents/create-transaction-agent";
import { LangChainAgent } from "../langchain/agents/langchain-agent";
import { AssistantChatServiceImpl } from "../services/assistant-chat-service";
import { AssistantServiceImpl } from "../services/assistant-service";
import { CreateTransactionFromTextServiceImpl } from "../services/create-transaction-from-text-service";
import { createAsyncSingleton } from "../utils/dependency-injection";
import {
  requireEnv,
  requireFloatEnv,
  requireIntEnv,
} from "../utils/require-env";
import { resolveLogger } from "./logger";
import { resolveChatMessageRepository } from "./repositories";
import {
  resolveAccountService,
  resolveAggregateTransactionsService,
  resolveCategoryService,
  resolveTransactionService,
} from "./services";

const DEFAULT_CHAT_HISTORY_MAX_MESSAGES = 20;
const DEFAULT_CHAT_MESSAGE_TTL_SECONDS = 86400; // 24 hours in seconds

const DEFAULT_LANGCHAIN_MAX_TOKENS = 2000;
const DEFAULT_LANGCHAIN_TEMPERATURE = 0.2;
const DEFAULT_LANGCHAIN_TIMEOUT = 30;
export const DEFAULT_LANGCHAIN_MODEL_ID = "bedrock:openai.gpt-oss-120b-1:0";

registerProviderForBundling("bedrock", aws);
registerProviderForBundling("openai", openai);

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

export const resolveAssistantAgent = createAsyncSingleton(
  async () =>
    new LangChainAgent(
      createAssistantAgent({
        model: await resolveChatModel(),
        accountService: resolveAccountService(),
        aggregateTransactionsService: resolveAggregateTransactionsService(),
        categoryService: resolveCategoryService(),
        logger: resolveLogger(),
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
        transactionService: resolveTransactionService(),
      }),
    ),
);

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
