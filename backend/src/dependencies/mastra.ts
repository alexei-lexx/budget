import { bedrock } from "@ai-sdk/amazon-bedrock";
import { openai } from "@ai-sdk/openai";
import { Mastra } from "@mastra/core";
import { LibSQLStore } from "@mastra/libsql";
import { MastraStorageExporter, Observability } from "@mastra/observability";
import { createProviderRegistry } from "ai";
import { z } from "zod";
import { createCreateTransactionAgent } from "../mastra/agents/create-transaction-agent";
import { createSingleton } from "../utils/dependency-injection";
import {
  requireEnv,
  requireFloatEnv,
  requireIntEnv,
} from "../utils/require-env";
import {
  DEFAULT_LANGCHAIN_MAX_TOKENS,
  DEFAULT_LANGCHAIN_MODEL_ID,
  DEFAULT_LANGCHAIN_TEMPERATURE,
  DEFAULT_LANGCHAIN_TIMEOUT,
} from "./ai-defaults";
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

const resolveCreateTransactionMastraAgent = createSingleton(() => {
  const modelId = modelIdSchema.parse(
    requireEnv("LANGCHAIN_MODEL_ID", DEFAULT_LANGCHAIN_MODEL_ID),
  );
  const timeoutSeconds = requireIntEnv(
    "LANGCHAIN_TIMEOUT",
    DEFAULT_LANGCHAIN_TIMEOUT,
  );

  return createCreateTransactionAgent({
    // The registry splits the model ID at the first ":"
    // into provider and model.
    model: createProviderRegistry({ bedrock, openai }).languageModel(modelId),
    modelSettings: {
      maxOutputTokens: requireIntEnv(
        "LANGCHAIN_MAX_TOKENS",
        DEFAULT_LANGCHAIN_MAX_TOKENS,
      ),
      // OpenAI reasoning models reject temperature.
      temperature: modelId.startsWith("bedrock:")
        ? requireFloatEnv(
            "LANGCHAIN_TEMPERATURE",
            DEFAULT_LANGCHAIN_TEMPERATURE,
          )
        : undefined,
      timeoutMs: timeoutSeconds * 1000,
    },
    deps: {
      accountService: resolveAccountService(),
      aggregateTransactionsService: resolveAggregateTransactionsService(),
      categoryService: resolveCategoryService(),
      logger: resolveLogger(),
      transactionService: resolveTransactionService(),
    },
  });
});

// For Mastra Studio only: the trace storage is a local file.
export const resolveMastra = createSingleton(() => {
  const createTransactionAgent = resolveCreateTransactionMastraAgent();

  return new Mastra({
    agents: {
      [createTransactionAgent.id]: createTransactionAgent,
    },
    // Only traces use this storage. They contain financial data,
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
