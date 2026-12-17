import DataLoader from "dataloader";
import { AuthContext } from "../auth/jwt-auth";
import { UserRepository } from "../ports/repositories/user-repository";
import { AccountService } from "../ports/services/account-service";
import { AssistantChatService } from "../ports/services/assistant-chat-service";
import { ByCategoryReportService } from "../ports/services/by-category-report-service";
import { CategoryService } from "../ports/services/category-service";
import { CreateTransactionFromTextService } from "../ports/services/create-transaction-from-text-service";
import { CurrencyService } from "../ports/services/currency-service";
import { ExpenseTrendService } from "../ports/services/expense-trend-service";
import { TelegramBotService } from "../ports/services/telegram-bot-service";
import { TransactionService } from "../ports/services/transaction-service";
import { TransferService } from "../ports/services/transfer-service";
import { TrendPresetService } from "../ports/services/trend-preset-service";
import { UserService } from "../ports/services/user-service";
import { Id } from "../types/id";
import {
  TransactionEmbeddedAccount,
  TransactionEmbeddedCategory,
} from "./embedded-types";

export interface GraphQLContext {
  auth: AuthContext;
  userRepository: UserRepository;
  userService: UserService;
  categoryService: CategoryService;
  currencyService: CurrencyService;
  transactionService: TransactionService;
  accountService: AccountService;
  assistantChatService: AssistantChatService;
  createTransactionFromTextService: CreateTransactionFromTextService;
  transferService: TransferService;
  byCategoryReportService: ByCategoryReportService;
  expenseTrendService: ExpenseTrendService;
  trendPresetService: TrendPresetService;
  telegramBotService: TelegramBotService;
  accountLoader: DataLoader<Id, TransactionEmbeddedAccount>;
  categoryLoader: DataLoader<Id, TransactionEmbeddedCategory>;
}
