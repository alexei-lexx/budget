import { Result } from "effect";
import { TransactionType } from "../../models/transaction";
import { DateString } from "../../types/date-string";
import { Id } from "../../types/id";

export const AGGREGATE_GROUP_BY = ["ACCOUNT", "CATEGORY", "MONTH"] as const;

export type AggregateGroupBy = (typeof AGGREGATE_GROUP_BY)[number];

export interface AggregateTransactionsInput {
  userId: Id;
  startDate: DateString;
  endDate: DateString;
  accountIds?: Id[];
  categoryIds?: Id[];
  includeUncategorized?: true;
  types?: TransactionType[];
  includeTransactionsExcludedFromReports: boolean;
  groupBy?: AggregateGroupBy;
}

export interface AggregateTransactionsItem {
  type: TransactionType;
  currency: string;
  accountId?: Id;
  categoryId?: Id | null;
  month?: string;
  sum: number;
  count: number;
  min: number;
  max: number;
}

export type AggregateTransactionsOutput = Result.Result<
  AggregateTransactionsItem[],
  string
>;

export interface AggregateTransactionsService {
  call(input: AggregateTransactionsInput): Promise<AggregateTransactionsOutput>;
}
