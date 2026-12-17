import { Result } from "effect";
import { DateString } from "../../types/date-string";
import { Id } from "../../types/id";

export type TrendPeriodUnit = "MONTH" | "WEEK";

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
