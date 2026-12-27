import { createTool } from "@mastra/core/tools";
import { z } from "zod";
import { toToolOutput, toolOutputSchema } from "../../agent-dtos/tool-output";
import { TransactionType } from "../../models/transaction";
import {
  AGGREGATE_GROUP_BY,
  AggregateTransactionsItem,
  AggregateTransactionsService,
} from "../../ports/services/aggregate-transactions-service";
import { MAX_DATE_RANGE_DAYS } from "../../ports/services/date-range-policy";
import { toDateString } from "../../types/date-string";
import { toId } from "../../types/id";
import { requestContextSchema } from "./request-context";

const inputSchema = z.object({
  startDate: z.iso
    .date()
    .describe("Start date for filtering transactions (inclusive)"),
  endDate: z.iso
    .date()
    .describe("End date for filtering transactions (inclusive)"),
  accountIds: z
    .array(z.string().min(1).transform(toId))
    .optional()
    .describe("Account IDs to filter transactions by"),
  categoryIds: z
    .array(z.string().min(1).transform(toId))
    .optional()
    .describe("Category IDs to filter transactions by"),
  includeUncategorized: z
    .boolean()
    .optional()
    .describe("When true, also include transactions with no category"),
  types: z
    .array(z.enum(TransactionType))
    .optional()
    .describe("Transaction types to filter by"),
  includeTransactionsExcludedFromReports: z
    .boolean()
    .describe(
      "When false, transactions linked to a category flagged excludeFromReports are dropped before aggregating; when true, they are included",
    ),
  groupBy: z
    .enum(AGGREGATE_GROUP_BY)
    .optional()
    .describe(
      "Buckets each type/currency split further along one additional dimension",
    ),
});

// Typecheck fails when a field of the item is missing here.
// Without this check, Mastra removes the field from the output silently.
const itemSchema = z.toZod<AggregateTransactionsItem>()(
  z.object({
    type: z.enum(TransactionType),
    currency: z.string(),
    accountId: z.string().transform(toId).optional(),
    categoryId: z.string().transform(toId).nullable().optional(),
    month: z.string().optional(),
    sum: z.number(),
    count: z.number(),
    min: z.number(),
    max: z.number(),
  }),
);

const outputSchema = toolOutputSchema(z.array(itemSchema));

const description = `
Compute sum, count, min, and max over transactions that match a filter, without returning the transactions.
Results are split by transaction type and currency; one result never mixes types or currencies.
sum, min, and max use unsigned amounts.
groupBy splits each result further by account, category, or month.
The date range must not exceed ${MAX_DATE_RANGE_DAYS} days.
`.trim();

export const createAggregateTransactionsTool = ({
  aggregateTransactionsService,
}: {
  aggregateTransactionsService: AggregateTransactionsService;
}) =>
  createTool({
    id: "aggregate_transactions",
    description,
    inputSchema,
    outputSchema,
    requestContextSchema,
    execute: async (
      {
        startDate,
        endDate,
        accountIds,
        categoryIds,
        includeUncategorized,
        types,
        includeTransactionsExcludedFromReports,
        groupBy,
      },
      { requestContext },
    ) => {
      const result = await aggregateTransactionsService.call({
        userId: requestContext.get("userId"),
        startDate: toDateString(startDate),
        endDate: toDateString(endDate),
        ...(accountIds && { accountIds }),
        ...(categoryIds && { categoryIds }),
        ...(includeUncategorized && { includeUncategorized }),
        ...(types && { types }),
        includeTransactionsExcludedFromReports,
        ...(groupBy && { groupBy }),
      });

      return toToolOutput(result);
    },
  });
