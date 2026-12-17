import { Result } from "effect";
import { Temporal } from "temporal-polyfill";
import { Transaction } from "../models/transaction";
import { LOOKBACK_MAX, LOOKBACK_MIN } from "../models/trend-preset";
import { CategoryRepository } from "../ports/repositories/category-repository";
import { TransactionRepository } from "../ports/repositories/transaction-repository";
import { DateString, toDateString } from "../types/date-string";
import { Id } from "../types/id";
import { mean } from "../utils/mean";
import { median } from "../utils/median";

type TrendPeriodUnit = "MONTH" | "WEEK";

export interface ExpenseTrendInput {
  userId: Id;
  periodUnit: TrendPeriodUnit;
  lookback: number;
  currency: string;
  today: DateString;
  categoryIds?: Id[];
  includeUncategorized?: true;
}

export interface ExpenseTrend {
  points: {
    periodStart: DateString;
    amount: number;
    isCurrent: boolean;
  }[];
  pastMedian: number;
  pastMedianAtSamePoint: number;
  pastMean: number;
  pastMeanAtSamePoint: number;
  elapsedDays: number;
}

export interface ExpenseTrendService {
  call(input: ExpenseTrendInput): Promise<Result.Result<ExpenseTrend, string>>;
}

/**
 * Computes net expenses per period for a slice of the user's spending,
 * plus two medians and two means over the completed periods
 * used as reference lines.
 */
export class ExpenseTrendServiceImpl implements ExpenseTrendService {
  constructor(
    private transactionRepository: TransactionRepository,
    private categoryRepository: CategoryRepository,
  ) {}

  async call({
    userId,
    periodUnit,
    lookback,
    currency,
    today,
    categoryIds,
    includeUncategorized,
  }: ExpenseTrendInput): Promise<Result.Result<ExpenseTrend, string>> {
    if (
      !Number.isInteger(lookback) ||
      lookback < LOOKBACK_MIN ||
      lookback > LOOKBACK_MAX
    ) {
      return Result.fail(
        `Lookback must be a whole number from ${LOOKBACK_MIN} to ${LOOKBACK_MAX}`,
      );
    }
    if (currency.trim().length === 0) {
      return Result.fail("Currency must not be empty");
    }

    const periodStarts = this.buildPeriodStarts({
      periodUnit,
      today,
      lookback,
    });
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const currentPeriodStart = periodStarts[periodStarts.length - 1]!;
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    const firstPeriodStart = periodStarts[0]!;

    const transactions = await this.transactionRepository.findManyByUserId(
      userId,
      {
        categoryIds,
        currencies: [currency],
        dateAfter: firstPeriodStart,
        dateBefore: today,
        includeUncategorized,
        types: ["EXPENSE", "REFUND"],
      },
    );

    const includedTransactions =
      transactions.length > 0
        ? await this.excludeReportedOutTransactions(userId, transactions)
        : [];

    const buckets = this.bucketByPeriod({
      transactions: includedTransactions,
      periodUnit,
      periodStarts,
      today,
    });

    const points = periodStarts.map((periodStart, index) => ({
      periodStart,
      amount: this.sumAmount(buckets.get(periodStart) ?? []),
      isCurrent: index === lookback,
    }));

    const startPlainDate = Temporal.PlainDate.from(currentPeriodStart);
    const todayPlainDate = Temporal.PlainDate.from(today);
    const daysBetween = startPlainDate.until(todayPlainDate).days;
    const elapsedDays = daysBetween + 1; // +1 means today is included

    const pastAmountsAtSamePoint = periodStarts
      .slice(0, lookback)
      .map((periodStart) => {
        const cutoff = toDateString(
          Temporal.PlainDate.from(periodStart)
            .add({ days: elapsedDays - 1 })
            .toString(),
        );

        return this.sumAmount(
          (buckets.get(periodStart) ?? []).filter(
            (transaction) => transaction.date <= cutoff,
          ),
        );
      });

    const pastAmounts = points.slice(0, lookback).map((point) => point.amount);

    return Result.succeed({
      points,
      pastMedian: median(pastAmounts),
      pastMedianAtSamePoint: median(pastAmountsAtSamePoint),
      pastMean: mean(pastAmounts),
      pastMeanAtSamePoint: mean(pastAmountsAtSamePoint),
      elapsedDays,
    });
  }

  /**
   * Build the period grid oldest first:
   * `lookback` completed periods followed by the running one.
   */
  private buildPeriodStarts({
    periodUnit,
    today,
    lookback,
  }: {
    periodUnit: TrendPeriodUnit;
    today: DateString;
    lookback: number;
  }): DateString[] {
    const todayPlainDate = Temporal.PlainDate.from(today);
    const currentPeriodStart = this.beginningOfPeriod(
      periodUnit,
      todayPlainDate,
    );

    const periodStarts: DateString[] = [];
    for (let nPeriodsAgo = lookback; nPeriodsAgo >= 0; nPeriodsAgo -= 1) {
      const periodStart = this.subtractPeriods(
        periodUnit,
        currentPeriodStart,
        nPeriodsAgo,
      );

      periodStarts.push(toDateString(periodStart.toString()));
    }

    return periodStarts;
  }

  private async excludeReportedOutTransactions(
    userId: Id,
    transactions: Transaction[],
  ): Promise<Transaction[]> {
    const categories =
      await this.categoryRepository.findManyWithArchivedByUserId(userId);
    const excludedCategoryIds = new Set(
      categories
        .filter((category) => category.excludeFromReports)
        .map((category) => category.id),
    );

    return transactions.filter(
      (transaction) =>
        !transaction.categoryId ||
        !excludedCategoryIds.has(transaction.categoryId),
    );
  }

  private bucketByPeriod({
    transactions,
    periodUnit,
    periodStarts: periodStartDateStrings,
    today,
  }: {
    transactions: Transaction[];
    periodUnit: TrendPeriodUnit;
    periodStarts: DateString[];
    today: DateString;
  }): Map<DateString, Transaction[]> {
    const buckets = new Map<DateString, Transaction[]>(
      periodStartDateStrings.map((periodStart) => [periodStart, []]),
    );

    for (const transaction of transactions) {
      if (transaction.date > today) {
        continue;
      }

      const key = toDateString(
        this.beginningOfPeriod(
          periodUnit,
          Temporal.PlainDate.from(transaction.date),
        ).toString(),
      );
      buckets.get(key)?.push(transaction);
    }

    return buckets;
  }

  /**
   * Expense's signedAmount is negative
   * Refund's signedAmount is positive
   */
  private sumAmount(transactions: Transaction[]): number {
    return transactions.reduce(
      (total, transaction) => total - transaction.signedAmount,
      0,
    );
  }

  private beginningOfPeriod(
    periodUnit: TrendPeriodUnit,
    plainDate: Temporal.PlainDate,
  ): Temporal.PlainDate {
    switch (periodUnit) {
      case "MONTH":
        return plainDate.with({ day: 1 });
      case "WEEK":
        return plainDate.subtract({ days: plainDate.dayOfWeek - 1 });
    }
  }

  private subtractPeriods(
    periodUnit: TrendPeriodUnit,
    plainDate: Temporal.PlainDate,
    nPeriods: number,
  ): Temporal.PlainDate {
    switch (periodUnit) {
      case "MONTH":
        return plainDate.subtract({ months: nPeriods });
      case "WEEK":
        return plainDate.subtract({ weeks: nPeriods });
    }
  }
}
