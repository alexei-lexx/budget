import { bedrock } from "@ai-sdk/amazon-bedrock";
import { openai } from "@ai-sdk/openai";
import { Mastra } from "@mastra/core";
import { LibSQLStore } from "@mastra/libsql";
import { MastraStorageExporter, Observability } from "@mastra/observability";
import { createProviderRegistry } from "ai";
import { z } from "zod";
import { createAgentMemory } from "../mastra/agents/agent-memory";
import { createAssistantAgent } from "../mastra/agents/assistant-agent";
import { createCreateTransactionAgent } from "../mastra/agents/create-transaction-agent";
import { createSingleton } from "../utils/dependency-injection";
import {
  requireEnv,
  requireFloatEnv,
  requireIntEnv,
} from "../utils/require-env";
import {
  DEFAULT_CHAT_HISTORY_MAX_MESSAGES,
  DEFAULT_CHAT_MESSAGE_TTL_SECONDS,
  DEFAULT_CHAT_THREAD_TTL_SECONDS,
  DEFAULT_LANGCHAIN_MAX_TOKENS,
  DEFAULT_LANGCHAIN_MODEL_ID,
  DEFAULT_LANGCHAIN_TEMPERATURE,
  DEFAULT_LANGCHAIN_TIMEOUT,
} from "./ai-defaults";
import { resolveDynDocumentClient } from "./db";
import { resolveLogger } from "./logger";
import {
  resolveAccountService,
  resolveAggregateTransactionsService,
  resolveCategoryService,
  resolveTransactionService,
} from "./services";

const modelIdSchema = z.templateLiteral(
  [z.enum(["bedrock", "openai"]), ":", z.string()],
  { error: `LANGCHAIN_MODEL_ID must start with "bedrock:" or "openai:"` },
);

const resolveAgentModel = createSingleton(() => {
  const modelId = modelIdSchema.parse(
    requireEnv("LANGCHAIN_MODEL_ID", DEFAULT_LANGCHAIN_MODEL_ID),
  );

  // The registry splits the model ID at the first ":" into provider and model.
  return createProviderRegistry({ bedrock, openai }).languageModel(modelId);
});

const resolveAgentModelSettings = createSingleton(() => {
  const maxOutputTokens = requireIntEnv(
    "LANGCHAIN_MAX_TOKENS",
    DEFAULT_LANGCHAIN_MAX_TOKENS,
  );

  const temperature = requireFloatEnv(
    "LANGCHAIN_TEMPERATURE",
    DEFAULT_LANGCHAIN_TEMPERATURE,
  );

  const timeoutSeconds = requireIntEnv(
    "LANGCHAIN_TIMEOUT",
    DEFAULT_LANGCHAIN_TIMEOUT,
  );

  return {
    maxOutputTokens,
    // The OpenAI provider removes temperature
    // for reasoning models, because they reject it.
    temperature,
    timeout: { stepMs: timeoutSeconds * 1000 },
  };
});

const resolveAgentMemory = createSingleton(() =>
  createAgentMemory({
    documentClient: resolveDynDocumentClient(),
    tableName: requireEnv("MASTRA_MEMORY_TABLE_NAME"),
    maxMessages: requireIntEnv(
      "CHAT_HISTORY_MAX_MESSAGES",
      DEFAULT_CHAT_HISTORY_MAX_MESSAGES,
    ),
    messageTtlSeconds: requireIntEnv(
      "CHAT_MESSAGE_TTL_SECONDS",
      DEFAULT_CHAT_MESSAGE_TTL_SECONDS,
    ),
    threadTtlSeconds: requireIntEnv(
      "CHAT_THREAD_TTL_SECONDS",
      DEFAULT_CHAT_THREAD_TTL_SECONDS,
    ),
  }),
);

const resolveAssistantMastraAgent = createSingleton(() =>
  createAssistantAgent({
    model: resolveAgentModel(),
    modelSettings: resolveAgentModelSettings(),
    memory: resolveAgentMemory(),
    deps: {
      accountService: resolveAccountService(),
      aggregateTransactionsService: resolveAggregateTransactionsService(),
      categoryService: resolveCategoryService(),
      createTransactionAgent: resolveCreateTransactionMastraAgent(),
      logger: resolveLogger(),
      transactionService: resolveTransactionService(),
    },
  }),
);

const resolveCreateTransactionMastraAgent = createSingleton(() =>
  createCreateTransactionAgent({
    model: resolveAgentModel(),
    modelSettings: resolveAgentModelSettings(),
    deps: {
      accountService: resolveAccountService(),
      aggregateTransactionsService: resolveAggregateTransactionsService(),
      categoryService: resolveCategoryService(),
      logger: resolveLogger(),
      transactionService: resolveTransactionService(),
    },
  }),
);

// For Mastra Studio only: the trace storage is a local file.
export const resolveMastra = createSingleton(() => {
  const assistantAgent = resolveAssistantMastraAgent();
  const createTransactionAgent = resolveCreateTransactionMastraAgent();

  return new Mastra({
    agents: {
      [assistantAgent.id]: assistantAgent,
      [createTransactionAgent.id]: createTransactionAgent,
    },
    // Only traces use this storage, because the agent memory has its own.
    // Traces contain financial data,
    // so no exporter sends them to another service.
    storage: new LibSQLStore({
      id: "mastra-storage",
      url: requireEnv("MASTRA_STORAGE_URL"),
    }),
    observability: new Observability({
      configs: {
        default: {
          serviceName: "budget-backend",
          exporters: [new MastraStorageExporter()],
        },
      },
    }),
  });
});
