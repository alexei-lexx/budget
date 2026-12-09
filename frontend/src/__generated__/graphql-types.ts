export type Maybe<T> = T | null | undefined;
export type InputMaybe<T> = T | null | undefined;
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string; }
  String: { input: string; output: string; }
  Boolean: { input: boolean; output: boolean; }
  Int: { input: number; output: number; }
  Float: { input: number; output: number; }
};

export type Account = {
  __typename?: 'Account';
  balance: Scalars['Float']['output'];
  currency: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  initialBalance: Scalars['Float']['output'];
  name: Scalars['String']['output'];
};

export type AgentTraceMessage = AgentTraceText | AgentTraceToolCall | AgentTraceToolError | AgentTraceToolResult;

export type AgentTraceText = {
  __typename?: 'AgentTraceText';
  content: Scalars['String']['output'];
};

export type AgentTraceToolCall = {
  __typename?: 'AgentTraceToolCall';
  input: Scalars['String']['output'];
  toolName: Scalars['String']['output'];
};

export type AgentTraceToolError = {
  __typename?: 'AgentTraceToolError';
  message: Scalars['String']['output'];
  toolName: Scalars['String']['output'];
};

export type AgentTraceToolResult = {
  __typename?: 'AgentTraceToolResult';
  output: Scalars['String']['output'];
  toolName: Scalars['String']['output'];
};

export type AssistantFailure = {
  __typename?: 'AssistantFailure';
  agentTrace: Array<AgentTraceMessage>;
  message: Scalars['String']['output'];
  sessionId: Scalars['ID']['output'];
};

export type AssistantInput = {
  /**
   * Whether the question was captured via voice recognition.
   * When true, the assistant agent uses voice-input disambiguation when creating transactions.
   */
  isVoiceInput?: InputMaybe<Scalars['Boolean']['input']>;
  question: Scalars['String']['input'];
  sessionId?: InputMaybe<Scalars['ID']['input']>;
};

export type AssistantOutput = AssistantFailure | AssistantSuccess;

export type AssistantSuccess = {
  __typename?: 'AssistantSuccess';
  agentTrace: Array<AgentTraceMessage>;
  answer: Scalars['String']['output'];
  sessionId: Scalars['ID']['output'];
};

export type ByCategoryReport = {
  __typename?: 'ByCategoryReport';
  categories: Array<ByCategoryReportCategory>;
  currencyTotals: Array<ByCategoryReportCurrencyTotal>;
  month?: Maybe<Scalars['Int']['output']>;
  type: ReportType;
  year: Scalars['Int']['output'];
};

export type ByCategoryReportCategory = {
  __typename?: 'ByCategoryReportCategory';
  category?: Maybe<ByCategoryReportEmbeddedCategory>;
  currencyBreakdowns: Array<ByCategoryReportCurrencyBreakdown>;
  topTransactions: Array<Transaction>;
  totalTransactionCount: Scalars['Int']['output'];
};

export type ByCategoryReportCurrencyBreakdown = {
  __typename?: 'ByCategoryReportCurrencyBreakdown';
  currency: Scalars['String']['output'];
  percentage: Scalars['Int']['output'];
  totalAmount: Scalars['Float']['output'];
};

export type ByCategoryReportCurrencyTotal = {
  __typename?: 'ByCategoryReportCurrencyTotal';
  currency: Scalars['String']['output'];
  totalAmount: Scalars['Float']['output'];
};

export type ByCategoryReportEmbeddedCategory = {
  __typename?: 'ByCategoryReportEmbeddedCategory';
  id: Scalars['ID']['output'];
  isArchived: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
};

export type Category = {
  __typename?: 'Category';
  excludeFromReports: Scalars['Boolean']['output'];
  id: Scalars['ID']['output'];
  name: Scalars['String']['output'];
  type: CategoryType;
};

export type CategoryType =
  | 'EXPENSE'
  | 'INCOME';

export type CreateAccountInput = {
  currency: Scalars['String']['input'];
  initialBalance: Scalars['Float']['input'];
  name: Scalars['String']['input'];
};

export type CreateCategoryInput = {
  excludeFromReports: Scalars['Boolean']['input'];
  name: Scalars['String']['input'];
  type: CategoryType;
};

export type CreateTransactionFromTextFailure = {
  __typename?: 'CreateTransactionFromTextFailure';
  agentTrace: Array<AgentTraceMessage>;
  message: Scalars['String']['output'];
};

/** Input for creating a transaction from a natural-language text description. */
export type CreateTransactionFromTextInput = {
  /**
   * Whether the text was captured via voice recognition.
   * When true, the agent checks whether integer amounts may represent spoken prices collapsed by speech-to-text.
   */
  isVoiceInput?: InputMaybe<Scalars['Boolean']['input']>;
  /**
   * Free-text description of the transaction.
   * Examples: "spent 45 euro at rewe yesterday", "received salary 4500 USD", "got a refund from zalando 29.99"
   */
  text: Scalars['String']['input'];
};

export type CreateTransactionFromTextOutput = CreateTransactionFromTextFailure | CreateTransactionFromTextSuccess;

export type CreateTransactionFromTextSuccess = {
  __typename?: 'CreateTransactionFromTextSuccess';
  agentTrace: Array<AgentTraceMessage>;
  transaction: Transaction;
};

export type CreateTransactionInput = {
  accountId: Scalars['ID']['input'];
  amount: Scalars['Float']['input'];
  categoryId?: InputMaybe<Scalars['ID']['input']>;
  date: Scalars['String']['input'];
  description?: InputMaybe<Scalars['String']['input']>;
  type: TransactionType;
};

export type CreateTransferInput = {
  amount: Scalars['Float']['input'];
  date: Scalars['String']['input'];
  description?: InputMaybe<Scalars['String']['input']>;
  fromAccountId: Scalars['ID']['input'];
  toAccountId: Scalars['ID']['input'];
};

export type CreateTrendPresetInput = {
  categoryIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  currency: Scalars['String']['input'];
  includeUncategorized?: InputMaybe<Scalars['Boolean']['input']>;
  lookback: Scalars['Int']['input'];
  periodUnit: TrendPeriodUnit;
};

export type ExpenseTrend = {
  __typename?: 'ExpenseTrend';
  /** Days elapsed in the running period, counting today. */
  elapsedDays: Scalars['Int']['output'];
  pastMean: Scalars['Float']['output'];
  pastMeanAtSamePoint: Scalars['Float']['output'];
  pastMedian: Scalars['Float']['output'];
  pastMedianAtSamePoint: Scalars['Float']['output'];
  points: Array<ExpenseTrendPoint>;
};

export type ExpenseTrendInput = {
  categoryIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  currency: Scalars['String']['input'];
  includeUncategorized?: InputMaybe<Scalars['Boolean']['input']>;
  /** Number of completed periods to plot before the running one. Accepts any whole number from 1 to 24. */
  lookback: Scalars['Int']['input'];
  periodUnit: TrendPeriodUnit;
  /** The client's current date as YYYY-MM-DD. Determines the running period. */
  today: Scalars['String']['input'];
};

export type ExpenseTrendPoint = {
  __typename?: 'ExpenseTrendPoint';
  amount: Scalars['Float']['output'];
  isCurrent: Scalars['Boolean']['output'];
  /** First day of the period as YYYY-MM-DD. */
  periodStart: Scalars['String']['output'];
};

export type Mutation = {
  __typename?: 'Mutation';
  askAssistant: AssistantOutput;
  connectTelegramBot: TelegramBot;
  createAccount: Account;
  createCategory: Category;
  createTransaction: Transaction;
  createTransactionFromText: CreateTransactionFromTextOutput;
  createTransfer: Transfer;
  createTrendPreset: TrendPreset;
  deleteAccount?: Maybe<Scalars['Boolean']['output']>;
  deleteCategory: Category;
  deleteTransaction: Transaction;
  deleteTransfer?: Maybe<Scalars['Boolean']['output']>;
  deleteTrendPreset?: Maybe<Scalars['Boolean']['output']>;
  disconnectTelegramBot?: Maybe<Scalars['Boolean']['output']>;
  ensureUser: User;
  regenerateMcpToken: UserSettings;
  updateAccount: Account;
  updateCategory: Category;
  updateTransaction: Transaction;
  updateTransfer: Transfer;
  updateUserSettings: UserSettings;
};


export type MutationAskAssistantArgs = {
  input: AssistantInput;
};


export type MutationConnectTelegramBotArgs = {
  token: Scalars['String']['input'];
};


export type MutationCreateAccountArgs = {
  input: CreateAccountInput;
};


export type MutationCreateCategoryArgs = {
  input: CreateCategoryInput;
};


export type MutationCreateTransactionArgs = {
  input: CreateTransactionInput;
};


export type MutationCreateTransactionFromTextArgs = {
  input: CreateTransactionFromTextInput;
};


export type MutationCreateTransferArgs = {
  input: CreateTransferInput;
};


export type MutationCreateTrendPresetArgs = {
  input: CreateTrendPresetInput;
};


export type MutationDeleteAccountArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteCategoryArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteTransactionArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteTransferArgs = {
  id: Scalars['ID']['input'];
};


export type MutationDeleteTrendPresetArgs = {
  id: Scalars['ID']['input'];
};


export type MutationUpdateAccountArgs = {
  input: UpdateAccountInput;
};


export type MutationUpdateCategoryArgs = {
  input: UpdateCategoryInput;
};


export type MutationUpdateTransactionArgs = {
  input: UpdateTransactionInput;
};


export type MutationUpdateTransferArgs = {
  input: UpdateTransferInput;
};


export type MutationUpdateUserSettingsArgs = {
  input: UpdateUserSettingsInput;
};

export type PageInfo = {
  __typename?: 'PageInfo';
  endCursor?: Maybe<Scalars['String']['output']>;
  hasNextPage: Scalars['Boolean']['output'];
  hasPreviousPage: Scalars['Boolean']['output'];
  startCursor?: Maybe<Scalars['String']['output']>;
};

export type PaginationInput = {
  after?: InputMaybe<Scalars['String']['input']>;
  first?: InputMaybe<Scalars['Int']['input']>;
};

export type Query = {
  __typename?: 'Query';
  accounts: Array<Account>;
  byCategoryReport: ByCategoryReport;
  categories: Array<Category>;
  expenseTrend: ExpenseTrend;
  supportedCurrencies: Array<Scalars['String']['output']>;
  supportedInterfaceLanguages: Array<Scalars['String']['output']>;
  telegramBot?: Maybe<TelegramBot>;
  testTelegramBot?: Maybe<Scalars['Boolean']['output']>;
  transactionDescriptionSuggestions: Array<Scalars['String']['output']>;
  transactionPatterns: Array<TransactionPattern>;
  transactions: TransactionConnection;
  transfer?: Maybe<Transfer>;
  trendPresets: Array<TrendPreset>;
  userSettings: UserSettings;
};


export type QueryByCategoryReportArgs = {
  month?: InputMaybe<Scalars['Int']['input']>;
  type: ReportType;
  year: Scalars['Int']['input'];
};


export type QueryCategoriesArgs = {
  type?: InputMaybe<CategoryType>;
};


export type QueryExpenseTrendArgs = {
  input: ExpenseTrendInput;
};


export type QueryTransactionDescriptionSuggestionsArgs = {
  searchText: Scalars['String']['input'];
};


export type QueryTransactionPatternsArgs = {
  type: TransactionPatternType;
};


export type QueryTransactionsArgs = {
  filters?: InputMaybe<TransactionFilterInput>;
  pagination?: InputMaybe<PaginationInput>;
};


export type QueryTransferArgs = {
  id: Scalars['ID']['input'];
};

export type ReportType =
  | 'EXPENSE'
  | 'INCOME';

export type TelegramBot = {
  __typename?: 'TelegramBot';
  id: Scalars['ID']['output'];
  maskedToken: Scalars['String']['output'];
};

/**
 * Transaction with embedded account and category data.
 * Eliminates N+1 queries by fetching account and category data directly without separate lookups.
 * Breaking change: accountId and categoryId fields removed (use account.id and category.id instead).
 */
export type Transaction = {
  __typename?: 'Transaction';
  account: TransactionEmbeddedAccount;
  amount: Scalars['Float']['output'];
  category?: Maybe<TransactionEmbeddedCategory>;
  compoundTransaction?: Maybe<TransactionEmbeddedCompoundTransaction>;
  currency: Scalars['String']['output'];
  date: Scalars['String']['output'];
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  transferId?: Maybe<Scalars['String']['output']>;
  type: TransactionType;
};

export type TransactionConnection = {
  __typename?: 'TransactionConnection';
  edges: Array<TransactionEdge>;
  pageInfo: PageInfo;
  totalCount: Scalars['Int']['output'];
};

export type TransactionEdge = {
  __typename?: 'TransactionEdge';
  cursor: Scalars['String']['output'];
  node: Transaction;
};

/**
 * Lightweight account representation embedded in Transaction responses.
 * Always reflects the current state of the account at query time.
 * If an account ID exists but the entity cannot be found (data integrity edge case),
 * stub data with name "Unknown" is returned instead of null.
 */
export type TransactionEmbeddedAccount = {
  __typename?: 'TransactionEmbeddedAccount';
  id: Scalars['ID']['output'];
  isArchived: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
};

/**
 * Lightweight category representation embedded in Transaction responses.
 * Always reflects the current state of the category at query time.
 * If a category ID exists but the entity cannot be found (data integrity edge case),
 * stub data with name "Unknown" is returned instead of null.
 * If category ID is null (uncategorized transaction), the category field returns null.
 */
export type TransactionEmbeddedCategory = {
  __typename?: 'TransactionEmbeddedCategory';
  id: Scalars['ID']['output'];
  isArchived: Scalars['Boolean']['output'];
  name: Scalars['String']['output'];
};

/** Shared total for a transaction that is one leg of a compound transaction. */
export type TransactionEmbeddedCompoundTransaction = {
  __typename?: 'TransactionEmbeddedCompoundTransaction';
  id: Scalars['ID']['output'];
  totalAmount: Scalars['Float']['output'];
};

export type TransactionFilterInput = {
  accountIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  categoryIds?: InputMaybe<Array<Scalars['ID']['input']>>;
  dateAfter?: InputMaybe<Scalars['String']['input']>;
  dateBefore?: InputMaybe<Scalars['String']['input']>;
  includeUncategorized?: InputMaybe<Scalars['Boolean']['input']>;
  types?: InputMaybe<Array<TransactionType>>;
};

export type TransactionPattern = {
  __typename?: 'TransactionPattern';
  accountId: Scalars['ID']['output'];
  accountName: Scalars['String']['output'];
  categoryId: Scalars['ID']['output'];
  categoryName: Scalars['String']['output'];
};

export type TransactionPatternType =
  | 'EXPENSE'
  | 'INCOME'
  | 'REFUND';

export type TransactionType =
  | 'EXPENSE'
  | 'INCOME'
  | 'REFUND'
  | 'TRANSFER_IN'
  | 'TRANSFER_OUT';

export type Transfer = {
  __typename?: 'Transfer';
  id: Scalars['ID']['output'];
  inboundTransaction: Transaction;
  outboundTransaction: Transaction;
};

export type TrendPeriodUnit =
  | 'MONTH'
  | 'WEEK';

export type TrendPreset = {
  __typename?: 'TrendPreset';
  categoryIds: Array<Scalars['ID']['output']>;
  currency: Scalars['String']['output'];
  id: Scalars['ID']['output'];
  includeUncategorized?: Maybe<Scalars['Boolean']['output']>;
  lookback: Scalars['Int']['output'];
  periodUnit: TrendPeriodUnit;
};

export type UpdateAccountInput = {
  currency?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  initialBalance?: InputMaybe<Scalars['Float']['input']>;
  name?: InputMaybe<Scalars['String']['input']>;
};

export type UpdateCategoryInput = {
  excludeFromReports?: InputMaybe<Scalars['Boolean']['input']>;
  id: Scalars['ID']['input'];
  name?: InputMaybe<Scalars['String']['input']>;
  type?: InputMaybe<CategoryType>;
};

export type UpdateTransactionInput = {
  accountId?: InputMaybe<Scalars['ID']['input']>;
  amount?: InputMaybe<Scalars['Float']['input']>;
  categoryId?: InputMaybe<Scalars['ID']['input']>;
  date?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  id: Scalars['ID']['input'];
  type?: InputMaybe<TransactionType>;
};

export type UpdateTransferInput = {
  amount?: InputMaybe<Scalars['Float']['input']>;
  date?: InputMaybe<Scalars['String']['input']>;
  description?: InputMaybe<Scalars['String']['input']>;
  fromAccountId?: InputMaybe<Scalars['ID']['input']>;
  id: Scalars['ID']['input'];
  toAccountId?: InputMaybe<Scalars['ID']['input']>;
};

export type UpdateUserSettingsInput = {
  interfaceLanguage?: InputMaybe<Scalars['String']['input']>;
  transactionPatternsLimit?: InputMaybe<Scalars['Int']['input']>;
  voiceInputLanguage?: InputMaybe<Scalars['String']['input']>;
};

export type User = {
  __typename?: 'User';
  email: Scalars['String']['output'];
};

export type UserSettings = {
  __typename?: 'UserSettings';
  interfaceLanguage: Scalars['String']['output'];
  mcpToken: Scalars['String']['output'];
  transactionPatternsLimit: Scalars['Int']['output'];
  voiceInputLanguage?: Maybe<Scalars['String']['output']>;
};
