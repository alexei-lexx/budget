import { Result } from "effect";
import { z } from "zod";
import {
  TransactionConnectionDto,
  toTransactionConnectionDto,
} from "../../agent-dtos/transaction-connection-dto";
import { TransactionType } from "../../models/transaction";
import { TransactionService } from "../../ports/services/transaction-service";
import { DateString, toDateString } from "../../types/date-string";
import { Id, toId } from "../../types/id";
import { MAX_PAGE_SIZE } from "../../types/pagination";
import { buildGuideTokensField, verifyGuideTokens } from "./guides";
import { Tool } from "./tool";

const requiredGuides = ["basics"] as const;

export async function getTransactions(
  {
    startDate,
    endDate,
    accountIds,
    categoryIds,
    types,
    after,
    guideTokens,
  }: {
    startDate: DateString;
    endDate: DateString;
    accountIds?: Id[];
    categoryIds?: Id[];
    types?: TransactionType[];
    after?: string;
    guideTokens: string[];
  },
  {
    transactionService,
    userId,
  }: {
    transactionService: TransactionService;
    userId: Id;
  },
): Promise<Result.Result<TransactionConnectionDto, string>> {
  const verification = verifyGuideTokens({
    guideTokens,
    requiredGuides,
  });
  if (Result.isFailure(verification)) return Result.fail(verification.failure);

  const connectionResult = await transactionService.findManyPaginated({
    userId,
    pagination: { first: MAX_PAGE_SIZE, after },
    filters: {
      dateAfter: startDate,
      dateBefore: endDate,
      ...(accountIds && { accountIds }),
      ...(categoryIds && { categoryIds }),
      ...(types && { types }),
    },
  });
  if (Result.isFailure(connectionResult)) {
    return Result.fail(connectionResult.failure);
  }

  return Result.succeed(toTransactionConnectionDto(connectionResult.success));
}

const typesString = Object.values(TransactionType).join(", ");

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
    .describe(`Transaction types to filter by (${typesString})`),
  after: z
    .string()
    .min(1)
    .optional()
    .describe(
      "pageInfo.endCursor of the previous page, exactly as given. Omit for the first page",
    ),
  guideTokens: buildGuideTokensField(requiredGuides),
});

const description = `
Get user transactions filtered by date range and optionally
by one or more accountIds,
one or more categoryIds,
or one or more transaction types.
Returns at most ${MAX_PAGE_SIZE} transactions per call, newest date first.
To get all transactions, call again with the same filters
and after set to pageInfo.endCursor until pageInfo.hasNextPage is false.
Pass endCursor back exactly as given.
`.trim();

export function createGetTransactionsTool(deps: {
  transactionService: TransactionService;
  userId: Id;
}): Tool<{
  startDate: string;
  endDate: string;
  accountIds?: Id[];
  categoryIds?: Id[];
  types?: TransactionType[];
  after?: string;
  guideTokens: string[];
}> {
  return {
    name: "get_transactions",
    description,
    inputSchema,
    run: ({
      startDate,
      endDate,
      accountIds,
      categoryIds,
      types,
      after,
      guideTokens,
    }) =>
      getTransactions(
        {
          startDate: toDateString(startDate),
          endDate: toDateString(endDate),
          accountIds,
          categoryIds,
          types,
          after,
          guideTokens,
        },
        deps,
      ),
  };
}
