# Tasks

Each service group follows test-driven development:

- In the service test, import `XServiceImpl` and change `new XService(...)` to `new XServiceImpl(...)`; do not change the variable types, because group 12 changes them; run the test file and verify it fails
- In the service file, add the `XService` interface with the public methods, rename the class to `XServiceImpl implements XService`, and update `dependencies.ts`; run the test file and verify it passes

Copy the method signatures to the interface without changes.
Do not change method names or behavior.
Do not change the method order, except in group 11.
Groups 11 and 12 do not change behavior, so the existing tests pass before and after each task.

All paths are relative to `backend/src/`, except `docs/`.

## 1. Constitution Rule

- [x] 1.1 In `docs/constitution.md`, replace the 2 bullets in the "Implementation" list of the "Backend Services" section with the 4 bullets from design.md; verify `git diff docs/constitution.md` shows only this change

## 2. ByCategoryReportService

- [x] 2.1 Make the test change in `services/by-category-report-service.test.ts`; verify `npm test -- src/services/by-category-report-service.test.ts` fails
- [x] 2.2 Add the interface with `call`, rename the class in `services/by-category-report-service.ts`, and update `dependencies.ts`; verify the test file from 2.1 passes

## 3. CreateTransactionFromTextService

- [x] 3.1 Make the test change in `services/create-transaction-from-text-service.test.ts`; verify `npm test -- src/services/create-transaction-from-text-service.test.ts` fails
- [x] 3.2 Add the interface with `call`, rename the class in `services/create-transaction-from-text-service.ts`, and update `dependencies.ts`; keep `CreateTransactionFromTextInput` and `CreateTransactionFromTextOutput` not exported; verify the test file from 3.1 passes

## 4. ExpenseTrendService

- [x] 4.1 Make the test change in `services/expense-trend-service.test.ts`; verify `npm test -- src/services/expense-trend-service.test.ts` fails
- [x] 4.2 Add the interface with `call`, rename the class in `services/expense-trend-service.ts`, and update `dependencies.ts`; verify the test file from 4.1 passes

## 5. ProcessTelegramMessageService

- [x] 5.1 Make the test change in `services/process-telegram-message-service.test.ts`; verify `npm test -- src/services/process-telegram-message-service.test.ts` fails
- [x] 5.2 Add the interface with `call`, rename the class in `services/process-telegram-message-service.ts`, and update `dependencies.ts`; verify the test file from 5.1 passes

## 6. TelegramBotService

- [x] 6.1 Make the test change in `services/telegram-bot-service.test.ts`; verify `npm test -- src/services/telegram-bot-service.test.ts` fails
- [x] 6.2 Add the interface with `findOneConnected`, `test`, `connect`, `disconnect`, and `acceptMessage`, rename the class in `services/telegram-bot-service.ts`, and update `dependencies.ts`; verify the test file from 6.1 passes

## 7. TransferService

- [x] 7.1 Make the test change in `services/transfer-service.test.ts`; verify `npm test -- src/services/transfer-service.test.ts` fails
- [x] 7.2 Add the interface with `getById`, `create`, `delete`, and `update`, rename the class in `services/transfer-service.ts`, and update `dependencies.ts`; verify the test file from 7.1 passes

## 8. TrendPresetService

- [x] 8.1 Make the test change in `services/trend-preset-service.test.ts`; verify `npm test -- src/services/trend-preset-service.test.ts` fails
- [x] 8.2 Add the interface with `findMany`, `create`, and `delete`, rename the class in `services/trend-preset-service.ts`, and update `dependencies.ts`; verify the test file from 8.1 passes

## 9. UserService

- [x] 9.1 Make the test change in `services/user-service.test.ts`; verify `npm test -- src/services/user-service.test.ts` fails
- [x] 9.2 Add the interface with `findOrCreateByEmail`, `getSettings`, `findMany`, `updateSettings`, and `regenerateMcpToken`, rename the class in `services/user-service.ts`, and update `dependencies.ts`; in the interface, repeat the inline parameter type of `updateSettings`; verify the test file from 9.1 passes

## 10. Service Mocks in Tests

- [x] 10.1 Add `test-utils/services/assistant-chat-service-mocks.ts` with `createMockAssistantChatService(): Mocked<AssistantChatService>`, as in `assistant-service-mocks.ts`; in `services/process-telegram-message-service.test.ts`, replace `{ call: vi.fn() }` with `createMockAssistantChatService()`; verify `npm test -- src/services/process-telegram-message-service.test.ts` passes
- [x] 10.2 In `langchain/tools/create-transaction.test.ts`, replace the hand-built mock and its `as unknown as` cast with `createMockTransactionService()`; verify `npm test -- src/langchain/tools/create-transaction.test.ts` passes

## 11. TransferService Method Order

- [x] 11.1 In `services/transfer-service.test.ts`, move the `describe("update")` block above the `describe("delete")` block; verify `npm test -- src/services/transfer-service.test.ts` passes
- [x] 11.2 In `services/transfer-service.ts`, move `update` above `delete` in the `TransferService` interface and in the `TransferServiceImpl` class; do not change the method bodies; verify the test file from 11.1 passes

## 12. Class Type in Service Tests

- [x] 12.1 In the tests of the 8 services from groups 2 to 9 and in `services/assistant-chat-service.test.ts`, `services/assistant-service.test.ts`, and `services/transaction-service.test.ts`, change the type of the service under test from `XService` to `XServiceImpl`; make sure `services/account-service.test.ts`, `services/aggregate-transactions-service.test.ts`, `services/category-service.test.ts`, and `services/currency-service.test.ts` declare `let service: XServiceImpl`, as before this change; verify the 15 test files pass and `npm run typecheck` passes

## 13. Integration Check

- [x] 13.1 Verify `git grep -n -E "new (ByCategoryReport|CreateTransactionFromText|ExpenseTrend|ProcessTelegramMessage|TelegramBot|Transfer|TrendPreset|User)Service\(" -- backend/src` shows no result
- [x] 13.2 Verify `git grep -n -E "class [A-Za-z]+Service\b" -- backend/src/services` shows no result
- [x] 13.3 Verify `git grep -n -E "let [a-zA-Z]*[sS]ervice: [A-Za-z]+Service;" -- 'backend/src/services/*.test.ts'` shows no result
- [x] 13.4 In `backend/`, run `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise`; verify all pass

## Constitution Compliance

- **Test Strategy**: complies. Each service group changes the test first. The service tests stay co-located and use mocked dependencies
- **Backend Services**: complies. Task 1.1 adds the rule, and groups 2 to 9 apply it
- **Backend Hexagonal Architecture**: complies. Consumers depend on the service interfaces
- **Code Quality Validation**: complies. Each group runs its test file, and task 13.4 runs the full pipeline
- No violations
