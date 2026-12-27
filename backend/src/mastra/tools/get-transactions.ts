import { createTool } from "@mastra/core/tools";
import { Result } from "effect";
import { z } from "zod";
import { toToolOutput, toolOutputSchema } from "../../agent-dtos/tool-output";
import {
  toTransactionConnectionDto,
  transactionConnectionDtoSchema,
} from "../../agent-dtos/transaction-connection-dto";
import { TransactionType } from "../../models/transaction";
import { TransactionService } from "../../ports/services/transaction-service";
import { toDateString } from "../../types/date-string";
import { toId } from "../../types/id";
import { MAX_PAGE_SIZE } from "../../types/pagination";
import { requestContextSchema } from "./request-context";

const inputSchema = z.object({
  startDate: z.iso
    .date()
    .describe(
      "Start date for filtering transactions (inclusive). Date format: YYYY-MM-DD",
    ),
  endDate: z.iso
    .date()
    .describe(
      "End date for filtering transactions (inclusive). Date format: YYYY-MM-DD",
    ),
  accountIds: z
    .array(z.string().min(1).transform(toId))
    .optional()
    .describe("Account IDs to filter transactions by (one or more)"),
  categoryIds: z
    .array(z.string().min(1).transform(toId))
    .optional()
    .describe("Category IDs to filter transactions by (one or more)"),
  types: z
    .array(z.enum(TransactionType))
    .optional()
    .describe(
      `Transaction types to filter by (${Object.values(TransactionType).join(", ")})`,
    ),
  after: z
    .string()
    .min(1)
    .optional()
    .describe(
      "pageInfo.endCursor of the previous page, exactly as given. Omit for the first page",
    ),
});

const outputSchema = toolOutputSchema(transactionConnectionDtoSchema);

export const createGetTransactionsTool = ({
  transactionService,
}: {
  transactionService: TransactionService;
}) =>
  createTool({
    id: "get_transactions",
    description: `Get filtered transactions by date range and optionally by one or more accountIds, one or more categoryIds, or one or more transaction types. Date format: YYYY-MM-DD. Returns at most ${MAX_PAGE_SIZE} transactions per call, newest date first. To get all transactions, call again with the same filters and after set to pageInfo.endCursor until pageInfo.hasNextPage is false. Pass endCursor back exactly as given.`,
    inputSchema,
    outputSchema,
    requestContextSchema,
    execute: async (
      { startDate, endDate, accountIds, categoryIds, types, after },
      { requestContext },
    ) => {
      const result = await transactionService.findManyPaginated({
        userId: requestContext.get("userId"),
        pagination: { first: MAX_PAGE_SIZE, after },
        filters: {
          dateAfter: toDateString(startDate),
          dateBefore: toDateString(endDate),
          ...(accountIds && { accountIds }),
          ...(categoryIds && { categoryIds }),
          ...(types && { types }),
        },
      });

      return toToolOutput(Result.map(result, toTransactionConnectionDto));
    },
  });
