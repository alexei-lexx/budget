# Tasks

The change moves code and adds no behavior, so it adds no tests.
The existing tests and the TypeScript compiler check each move.
Each service task follows a red-green order:

- Change the imports of the moved names in all consumers to `ports/services/<service-file>`; run `npm run typecheck` and verify it fails, because the port file does not exist
- Add the port file with the names below, remove these names from the service file, and import them in the service file from the port; run `npm run typecheck` and `npm test -- src/services/<service-file>.test.ts` and verify both pass

Consumers are files in `graphql/`, `mcp/`, `langchain/`, `test-utils/services/`, other services, and service tests.
Find them with `git grep -n "<service-file>\"" -- backend/src`.
Copy the moved code without changes, except that a moved type that is not exported becomes exported.
Do not re-export the moved names from the service file.

All paths are relative to `backend/src/`, except `docs/`.

## 1. Constitution

- [x] 1.1 In `docs/constitution.md`, make the 2 changes from "Constitution wording" in design.md; verify `git diff docs/constitution.md` shows only these changes

## 2. Service Ports

- [x] 2.1 `account-service`: move `AccountService`; verify as described above
- [x] 2.2 `aggregate-transactions-service`: move `AGGREGATE_GROUP_BY`, `AggregateGroupBy`, `AggregateTransactionsInput`, `AggregateTransactionsItem`, `AggregateTransactionsOutput`, and `AggregateTransactionsService`; verify as described above
- [x] 2.3 `assistant-service`: move `AssistantInput`, `AssistantOutput`, and `AssistantService`; verify as described above
- [x] 2.4 `assistant-chat-service`: move `AssistantChatInput`, `AssistantChatData`, `AssistantChatError`, `AssistantChatOutput`, and `AssistantChatService`; verify as described above
- [x] 2.5 `by-category-report-service`: move `ReportType`, `ByCategoryReportCurrencyBreakdown`, `ByCategoryReportCategory`, `ByCategoryReportCurrencyTotal`, `ByCategoryReport`, and `ByCategoryReportService`; verify as described above
- [x] 2.6 `category-service`: move `CategoryService`; verify as described above
- [x] 2.7 `create-transaction-from-text-service`: move `CreateTransactionFromTextInput`, `CreateTransactionFromTextOutput`, and `CreateTransactionFromTextService`; verify as described above
- [x] 2.8 `currency-service`: move `CurrencyService`; verify as described above
- [x] 2.9 `expense-trend-service`: move `TrendPeriodUnit`, `ExpenseTrendInput`, `ExpenseTrend`, and `ExpenseTrendService`; verify as described above
- [x] 2.10 `process-telegram-message-service`: move `ProcessTelegramMessageInput` and `ProcessTelegramMessageService`; verify as described above
- [x] 2.11 `telegram-bot-service`: move `MaskedTelegramBot` and `TelegramBotService`; verify as described above
- [x] 2.12 `transaction-service`: move `CreateTransactionServiceInput`, `CreateCompoundTransactionServiceInput`, `UpdateTransactionServiceInput`, `EnrichedTransactionPattern`, and `TransactionService`; keep the constants in the service file; verify as described above
- [x] 2.13 `transfer-service`: move `CreateTransferServiceInput`, `UpdateTransferServiceInput`, `TransferResult`, and `TransferService`; verify as described above
- [x] 2.14 `trend-preset-service`: move `CreateTrendPresetServiceInput` and `TrendPresetService`; verify as described above
- [x] 2.15 `user-service`: move `UserSettingsData` and `UserService`; verify as described above

## 3. Integration Check

- [x] 3.1 Verify `git grep -n -E "^export (interface|type) [A-Za-z]+" -- 'backend/src/services/*-service.ts'` shows no result
- [x] 3.2 Verify `git grep -n -E "from \"[./]*services/[a-z-]+-service\"" -- backend/src` shows only imports of `XServiceImpl` classes and of the `transaction-service.ts` constants
- [x] 3.3 Verify `git grep -n "services/" -- backend/src/ports` shows no result
- [x] 3.4 In `backend/`, run `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise`; verify all pass

## Constitution Compliance

- **Test Strategy**: complies. The change adds no behavior, so the existing co-located tests check it; each task runs the test file of its service
- **Backend Hexagonal Architecture**: complies after task 1.1
- **Backend Port Interfaces**: complies after task 1.1. The ports stay one per file
- **Code Quality Validation**: complies. Each task runs typecheck and its test file, and task 3.4 runs the full pipeline
- No violations
