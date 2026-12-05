import { Result } from "effect";
import { Temporal } from "temporal-polyfill";
import { z } from "zod";
import { MAX_PERIOD_DAYS } from "../../langchain/tools/get-transactions";
import {
  TransactionDto,
  toTransactionDto,
} from "../../langchain/tools/transaction-dto";
import { TransactionType } from "../../models/transaction";
import { TransactionRepository } from "../../ports/transaction-repository";
import { DateString, toDateString } from "../../types/date-string";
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
    guideTokens,
  }: {
    startDate: DateString;
    endDate: DateString;
    accountIds?: string[];
    categoryIds?: string[];
    types?: TransactionType[];
    guideTokens: string[];
  },
  {
    transactionRepository,
    userId,
  }: {
    transactionRepository: TransactionRepository;
    userId: string;
  },
): Promise<Result.Result<TransactionDto[], string>> {
  const verification = verifyGuideTokens({
    guideTokens,
    requiredGuides,
  });
  if (Result.isFailure(verification)) return Result.fail(verification.failure);

  if (startDate > endDate) {
    return Result.fail("startDate must not be after endDate");
  }

  const startPlainDate = Temporal.PlainDate.from(startDate);
  const endPlainDate = Temporal.PlainDate.from(endDate);
  const daysBetween = startPlainDate.until(endPlainDate).days;

  if (daysBetween > MAX_PERIOD_DAYS) {
    return Result.fail(`Date range must not exceed ${MAX_PERIOD_DAYS} days`);
  }

  const transactions = await transactionRepository.findManyByUserId(userId, {
    dateAfter: startDate,
    dateBefore: endDate,
    ...(accountIds && { accountIds }),
    ...(categoryIds && { categoryIds }),
    ...(types && { types }),
  });

  return Result.succeed(transactions.map(toTransactionDto));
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
    .array(z.string())
    .optional()
    .describe("Account IDs to filter transactions by (one or more)"),
  categoryIds: z
    .array(z.string())
    .optional()
    .describe("Category IDs to filter transactions by (one or more)"),
  types: z
    .array(z.enum(TransactionType))
    .optional()
    .describe(`Transaction types to filter by (${typesString})`),
  guideTokens: buildGuideTokensField(requiredGuides),
});

const description = `
Get user transactions filtered by date range and optionally
by one or more accountIds,
one or more categoryIds,
or one or more transaction types.
The given date range must not exceed ${MAX_PERIOD_DAYS} days.
`.trim();

export function createGetTransactionsTool(deps: {
  transactionRepository: TransactionRepository;
  userId: string;
}): Tool<{
  startDate: string;
  endDate: string;
  accountIds?: string[];
  categoryIds?: string[];
  types?: TransactionType[];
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
      guideTokens,
    }) =>
      getTransactions(
        {
          startDate: toDateString(startDate),
          endDate: toDateString(endDate),
          accountIds,
          categoryIds,
          types,
          guideTokens,
        },
        deps,
      ),
  };
}
