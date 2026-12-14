# Tasks

Each service group follows test-driven development:

- Rename the methods in the service test file, its `describe` blocks, and the service mocks first, then run the test file and verify it fails
- Rename the methods in the service interface, the class, and all callers, then run the test file and verify it passes

To find the callers of an old method, run `git grep -n -w <old-name> -- backend/src`.
Do not rename repository methods or GraphQL resolver keys with the same name, such as `findOneConnectedByUserId` in repositories or the `createAccount` mutation.

All paths are relative to `backend/src/`.

## 1. Code Style Rule

- [x] 1.1 In `docs/code-style.md`, change the `get` and `findMany` bullets to the text from design.md; verify `git diff docs/code-style.md` shows only these bullets changed

## 2. AccountService

- [x] 2.1 In `services/account-service.test.ts`, `test-utils/services/account-service-mocks.ts`, and the tests that mock the account service, rename `getAccountsByUser` to `findMany`, `createAccount` to `create`, `updateAccount` to `update`, and `deleteAccount` to `delete`; verify `npm test -- src/services/account-service.test.ts` fails
- [x] 2.2 Make the same renames in `services/account-service.ts` and its callers in GraphQL resolvers, MCP tools, and LangChain tools; verify the test files from 2.1 pass

## 3. CategoryService

- [x] 3.1 In `services/category-service.test.ts`, `test-utils/services/category-service-mocks.ts`, and the tests that mock the category service, rename `getCategoriesByUser` to `findMany`, `createCategory` to `create`, `updateCategory` to `update`, and `deleteCategory` to `delete`; verify `npm test -- src/services/category-service.test.ts` fails
- [x] 3.2 Make the same renames in `services/category-service.ts` and its callers in GraphQL resolvers, MCP tools, and LangChain tools; verify the test files from 3.1 pass

## 4. TrendPresetService

- [x] 4.1 In `services/trend-preset-service.test.ts`, rename `getTrendPresetsByUser` to `findMany`, `createTrendPreset` to `create`, and `deleteTrendPreset` to `delete`; verify `npm test -- src/services/trend-preset-service.test.ts` fails
- [x] 4.2 Make the same renames in `services/trend-preset-service.ts` and its callers; verify the test file from 4.1 passes

## 5. TransactionService

- [x] 5.1 In `services/transaction-service.test.ts`, `test-utils/services/transaction-service-mocks.ts`, and the tests that mock the transaction service, rename `getTransactionById` to `getById`, `getTransactionsByUser` to `findManyPaginated`, `getTransactionPatterns` to `computePatterns`, `getDescriptionSuggestions` to `searchDescriptions`, `createTransaction` to `create`, `createCompoundTransaction` to `createCompound`, `updateTransaction` to `update`, and `deleteTransaction` to `delete`; verify `npm test -- src/services/transaction-service.test.ts` fails
- [x] 5.2 Make the same renames in `services/transaction-service.ts` and its callers; keep the methods in their current place; verify the test files from 5.1 pass

## 6. TransferService

- [x] 6.1 In `services/transfer-service.test.ts`, rename `getTransfer` to `getById`, `createTransfer` to `create`, `updateTransfer` to `update`, and `deleteTransfer` to `delete`; change the "returns undefined when transfer not found" test to "fails when transfer not found" and expect `Result.fail` with the "Transfer not found or doesn't belong to user" message; verify `npm test -- src/services/transfer-service.test.ts` fails
- [x] 6.2 Make the same renames in `services/transfer-service.ts` and its callers; make `fetchValidatedTransfer` return `Result.fail(TRANSFER_NOT_FOUND_ERROR)` when it finds no transactions, and remove the separate missing-transfer check from `update`; verify the test file from 6.1 passes, including the `update` "not found" tests
- [x] 6.3 In `graphql/resolvers/transfer-resolvers.ts`, remove the `undefined` branch of the `transfer` resolver; verify `npm run typecheck` passes
- [x] 6.4 In `services/transfer-service.test.ts`, change the `delete` "fails when pair is missing TRANSFER_IN" test to expect the "Invalid transfer state: missing TRANSFER_IN transaction" message; verify the test fails
- [x] 6.5 In `services/transfer-service.ts`, move the body of `fetchValidatedTransfer` into `getById` and remove the helper; make `update` and `delete` call `getById`, and remove the separate transfer checks from `delete`; verify the test file from 6.4 passes

## 7. UserService

- [x] 7.1 In `services/user-service.test.ts`, rename `ensureUser` to `findOrCreateByEmail` and `getUsers` to `findMany`; verify `npm test -- src/services/user-service.test.ts` fails
- [x] 7.2 Make the same renames in `services/user-service.ts`, `graphql/resolvers/user-resolvers.ts`, and `scripts/seed-data.ts`; keep the `ensureUser` mutation name; verify the test file from 7.1 passes

## 8. CurrencyService

- [x] 8.1 In `services/currency-service.test.ts`, rename `getSupportedCurrencies` to `computeSupportedCurrencies`; verify `npm test -- src/services/currency-service.test.ts` fails
- [x] 8.2 Make the same rename in `services/currency-service.ts` and `graphql/resolvers/account-resolvers.ts`; verify the test file from 8.1 passes

## 9. TelegramBotService

- [x] 9.1 In `services/telegram-bot-service.test.ts`, rename the service method `findOneConnectedByUserId` to `findOneConnected` in the `describe` block and the service calls, and keep the repository mock names; verify `npm test -- src/services/telegram-bot-service.test.ts` fails
- [x] 9.2 Make the same rename in `services/telegram-bot-service.ts` and `graphql/resolvers/telegram-bot-resolvers.ts`, and keep the repository calls; verify the test file from 9.1 passes

## 10. Integration Check

- [x] 10.1 Verify `git grep -n -E "[sS]ervice\.(getAccountsByUser|createAccount|updateAccount|deleteAccount|getCategoriesByUser|createCategory|updateCategory|deleteCategory|getTrendPresetsByUser|createTrendPreset|deleteTrendPreset|getTransactionById|getTransactionsByUser|getTransactionPatterns|getDescriptionSuggestions|createTransaction|createCompoundTransaction|updateTransaction|deleteTransaction|getTransfer|createTransfer|updateTransfer|deleteTransfer|ensureUser|getUsers|getSupportedCurrencies|findOneConnectedByUserId)\b" -- backend/src` shows no result
- [x] 10.2 Verify the files in `test-utils/services/` and the `describe` blocks of the changed service tests have no old method names
- [x] 10.3 In `backend/`, run `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise`; verify all pass

## Constitution Compliance

- **Test Strategy**: complies. The service tests stay co-located and keep their coverage. Each group changes the tests first
- **Result Pattern**: complies. The renamed methods keep their Result return types. `TransferService.getById` uses the failure variant for a missing transfer
- **Backend GraphQL API**: complies. The schema does not change. The `transfer` resolver converts the failure to a GraphQL error
- **Code Quality Validation**: complies. Each group runs its test file, and task 10.3 runs the full pipeline
- No violations
