import { Result } from "effect";
import { tool } from "langchain";
import { z } from "zod";
import { toTransactionDto } from "../../agent-dtos/transaction-dto";
import { TransactionType } from "../../models/transaction";
import { TransactionRepository } from "../../ports/repositories/transaction-repository";
import {
  MAX_DATE_RANGE_DAYS,
  validateDateRange,
} from "../../services/date-range-policy";
import { toDateString } from "../../types/date-string";
import { toId } from "../../types/id";
import { agentContextSchema } from "../agents/agent-context";

const schema = z.object({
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
});

export const createGetTransactionsTool = ({
  transactionRepository,
}: {
  transactionRepository: TransactionRepository;
}) =>
  tool(
    async ({ startDate, endDate, accountIds, categoryIds, types }, config) => {
      const userId = agentContextSchema.shape.userId.parse(
        config?.context?.userId,
      );

      const validateDateRangeResult = validateDateRange(
        toDateString(startDate),
        toDateString(endDate),
      );
      if (Result.isFailure(validateDateRangeResult)) {
        return Result.fail(validateDateRangeResult.failure);
      }

      const transactions = await transactionRepository.findManyByUserId(
        userId,
        {
          dateAfter: toDateString(startDate),
          dateBefore: toDateString(endDate),
          ...(accountIds && { accountIds }),
          ...(categoryIds && { categoryIds }),
          ...(types && { types }),
        },
      );

      return Result.succeed(transactions.map(toTransactionDto));
    },
    {
      name: "get_transactions",
      description: `Get filtered transactions by date range and optionally by one or more accountIds, one or more categoryIds, or one or more transaction types. Date format: YYYY-MM-DD. The date range must not exceed ${MAX_DATE_RANGE_DAYS} days.`,
      schema,
    },
  );
