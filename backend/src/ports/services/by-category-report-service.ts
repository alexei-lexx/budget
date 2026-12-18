import { Result } from "effect";
import { Category } from "../../models/category";
import { Transaction } from "../../models/transaction";
import { Id } from "../../types/id";

export type ReportType = "INCOME" | "EXPENSE";

export interface ByCategoryReportCurrencyBreakdown {
  currency: string;
  totalAmount: number;
  percentage: number;
}

export interface ByCategoryReportCategory {
  category?: Category;
  currencyBreakdowns: ByCategoryReportCurrencyBreakdown[];
  topTransactions: Transaction[];
  totalTransactionCount: number;
}

export interface ByCategoryReportCurrencyTotal {
  currency: string;
  totalAmount: number;
}

export interface ByCategoryReport {
  year: number;
  month?: number;
  type: ReportType;
  categories: ByCategoryReportCategory[];
  currencyTotals: ByCategoryReportCurrencyTotal[];
}

export interface ByCategoryReportService {
  call(params: {
    userId: Id;
    year: number;
    month: number | undefined;
    type: ReportType;
  }): Promise<Result.Result<ByCategoryReport, string>>;
}
