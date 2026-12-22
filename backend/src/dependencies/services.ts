import { AccountServiceImpl } from "../services/account-service";
import { AggregateTransactionsServiceImpl } from "../services/aggregate-transactions-service";
import { ByCategoryReportServiceImpl } from "../services/by-category-report-service";
import { CategoryServiceImpl } from "../services/category-service";
import { CurrencyServiceImpl } from "../services/currency-service";
import { ExpenseTrendServiceImpl } from "../services/expense-trend-service";
import { TransactionServiceImpl } from "../services/transaction-service";
import { TransferServiceImpl } from "../services/transfer-service";
import { TrendPresetServiceImpl } from "../services/trend-preset-service";
import { UserServiceImpl } from "../services/user-service";
import { createSingleton } from "../utils/dependency-injection";
import {
  resolveAccountRepository,
  resolveAtomicWriter,
  resolveCategoryRepository,
  resolveTransactionRepository,
  resolveTrendPresetRepository,
  resolveUserRepository,
} from "./repositories";

export const resolveAccountService = createSingleton(
  () =>
    new AccountServiceImpl(
      resolveAccountRepository(),
      resolveTransactionRepository(),
    ),
);
export const resolveCategoryService = createSingleton(
  () =>
    new CategoryServiceImpl(
      resolveCategoryRepository(),
      resolveTransactionRepository(),
    ),
);
export const resolveCurrencyService = createSingleton(
  () => new CurrencyServiceImpl(resolveAccountRepository()),
);
export const resolveTransactionService = createSingleton(
  () =>
    new TransactionServiceImpl({
      accountRepository: resolveAccountRepository(),
      categoryRepository: resolveCategoryRepository(),
      transactionRepository: resolveTransactionRepository(),
      atomicWriter: resolveAtomicWriter(),
    }),
);
export const resolveTransferService = createSingleton(
  () =>
    new TransferServiceImpl({
      accountRepository: resolveAccountRepository(),
      transactionRepository: resolveTransactionRepository(),
      atomicWriter: resolveAtomicWriter(),
    }),
);
export const resolveUserService = createSingleton(
  () => new UserServiceImpl(resolveUserRepository()),
);

export const resolveAggregateTransactionsService = createSingleton(
  () =>
    new AggregateTransactionsServiceImpl(
      resolveTransactionRepository(),
      resolveCategoryRepository(),
    ),
);
export const resolveByCategoryReportService = createSingleton(
  () =>
    new ByCategoryReportServiceImpl(
      resolveTransactionRepository(),
      resolveCategoryRepository(),
    ),
);
export const resolveExpenseTrendService = createSingleton(
  () =>
    new ExpenseTrendServiceImpl(
      resolveTransactionRepository(),
      resolveCategoryRepository(),
    ),
);
export const resolveTrendPresetService = createSingleton(
  () => new TrendPresetServiceImpl(resolveTrendPresetRepository()),
);
