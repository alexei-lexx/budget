import { AgentTraceMessageType } from "../../ports/services/agent-trace";
import { Resolvers } from "../__generated__/resolvers-types";
import { accountResolvers } from "./account-resolvers";
import { assistantResolvers } from "./assistant-resolvers";
import { categoryResolvers } from "./category-resolvers";
import { createTransactionFromTextResolvers } from "./create-transaction-from-text-resolvers";
import { reportResolvers } from "./report-resolvers";
import { telegramBotResolvers } from "./telegram-bot-resolvers";
import { transactionResolvers } from "./transaction-resolvers";
import { transferResolvers } from "./transfer-resolvers";
import { trendsResolvers } from "./trends-resolvers";
import { userResolvers } from "./user-resolvers";
export { getAuthenticatedUser } from "./shared";

export const resolvers: Resolvers = {
  Query: {
    ...accountResolvers.Query,
    ...categoryResolvers.Query,
    ...reportResolvers.Query,
    ...telegramBotResolvers.Query,
    ...transactionResolvers.Query,
    ...transferResolvers.Query,
    ...trendsResolvers.Query,
    ...userResolvers.Query,
  },
  Mutation: {
    ...accountResolvers.Mutation,
    ...assistantResolvers.Mutation,
    ...categoryResolvers.Mutation,
    ...createTransactionFromTextResolvers.Mutation,
    ...telegramBotResolvers.Mutation,
    ...transactionResolvers.Mutation,
    ...transferResolvers.Mutation,
    ...trendsResolvers.Mutation,
    ...userResolvers.Mutation,
  },
  Transaction: transactionResolvers.Transaction,
  TransactionConnection: transactionResolvers.TransactionConnection,
  AgentTraceMessage: {
    // GraphQL requires a __resolveType function for union types so it knows
    // which concrete type to use when serialising each item in agentTrace[].
    // The service layer uses a discriminated union keyed on `type`, so we map
    // that value to the corresponding GraphQL type name here.
    __resolveType(obj) {
      // Guard against unexpected shapes coming from the service layer.
      if (typeof obj !== "object" || obj === null) return undefined;
      if (!("type" in obj) || typeof obj.type !== "string") return undefined;

      // Cast needed: obj is typed as the GraphQL output shape
      // (AgentTraceText | AgentTraceToolCall | AgentTraceToolResult
      // | AgentTraceToolError),
      // none of which declare `type`,
      // so the guard above only narrows obj.type to `string`.
      // Casting to the discriminant union
      // lets the switch below type-check its case labels.
      const type = obj.type as AgentTraceMessageType;

      switch (type) {
        case "TEXT":
          return "AgentTraceText";
        case "TOOL_CALL":
          return "AgentTraceToolCall";
        case "TOOL_RESULT":
          return "AgentTraceToolResult";
        case "TOOL_ERROR":
          return "AgentTraceToolError";
        // Unknown type — returning undefined causes a GraphQL error
        default:
          return undefined;
      }
    },
  },
};
