# Tasks

The change adds no behavior, so it adds no new tests.
Each signature task follows a red-green order:

- Change the tests and callers to the new signature from design.md; run `npm run typecheck` and verify it fails at the changed calls
- Change the signature and the body; run `npm run typecheck` and the test files of the changed code, and verify both pass

Find the callers with `git grep -n "<name>(" -- backend/src`.
Check `toHaveBeenCalledWith` assertions on mocks by hand, because the type checker does not see them.

All paths are relative to `backend/src/`, except `docs/`.

## 1. Code Style

- [x] 1.1 In `docs/code-style.md`, replace the 0–2 arguments rule with the text from "Allow keyword arguments for 1–2 parameters" in design.md; verify `git diff docs/code-style.md` shows only this change

## 2. Service Update Methods

- [x] 2.1 `AccountService.update`: change to `update({ id, userId, input })` in the port, the service, the GraphQL resolver, the MCP and LangChain tools, and their tests; verify as described above
- [x] 2.2 `CategoryService.update`: change to `update({ id, userId, input })` in the port, the service, the GraphQL resolver, the MCP and LangChain tools, and their tests; verify as described above
- [x] 2.3 `TransactionService.update`: change to `update({ id, userId, input })` in the port, the service, the GraphQL resolver, the MCP tool, and their tests; verify as described above
- [x] 2.4 `TransferService.update`: change to `update({ transferId, userId, input })` in the port, the service, the GraphQL resolver, and their tests; verify as described above

## 3. Other Service Methods

- [x] 3.1 `TransactionRepository.findManyByUserIdPaginated` and `TransactionService.findManyPaginated`: change both to one object `{ userId, pagination?, filters? }` in the ports, the repository, the service, the GraphQL resolver, and their tests; verify as described above, including `dyn-transaction-repository.db.test.ts`
- [x] 3.2 `TransactionService.computePatterns` and `searchDescriptions`: change to one object `{ userId, type | searchText, limit?, sampleSize? }` in the port, the service, the GraphQL resolver, and their tests; verify as described above
- [x] 3.3 `ByCategoryReportService.call`: change to `call({ userId, year, month, type })` with `month: number | undefined` in the port, the service, the GraphQL resolver, and the service test; verify as described above
- [x] 3.4 Private service methods: change `isDuplicateName` in `account-service.ts` and `category-service.ts`, `calculateCurrencyBreakdowns` in `by-category-report-service.ts`, and `subtractPeriods` in `expense-trend-service.ts` to one object; verify `npm run typecheck` and the test files of the 4 services pass
- [x] 3.5 Service `getById` and `delete`: change `AccountService.delete`, `CategoryService.delete`, `TransactionService.getById` and `delete`, and `TransferService.getById` and `delete` to one object `{ id | transferId, userId }` in the ports, the services, the GraphQL resolvers, the MCP tools, `create-transaction-from-text-service.ts`, and their tests; verify as described above

## 4. Models and Providers

- [x] 4.1 `Transaction` constructor: change to `constructor({ data, transientRelations?, skipInvariants? })` and change its 6 calls in `models/transaction.ts`; verify `npm run typecheck` and `npm test -- src/models/transaction.test.ts` pass
- [x] 4.2 `LambdaBackgroundJobDispatcher`: in `lambda-background-job-dispatcher.test.ts`, give the function name to every constructor call and remove the test that expects an error for a missing environment variable; then change the constructor to `constructor(backgroundJobFunctionName, lambdaClient?)`, remove the environment lookup and its error, and give `process.env["BACKGROUND_JOB_FUNCTION_NAME"]` to the constructor in `dependencies/index.ts`; verify `npm run typecheck` and `npm test -- src/providers/lambda-background-job-dispatcher.test.ts` pass

## 5. Plain Functions

- [x] 5.1 `formatGraphQLError`: change to `formatGraphQLError({ formattedError, error, logger })` in `graphql/server.ts` and `graphql/server.test.ts`; verify as described above
- [x] 5.2 `buildGuideToken`: change to `buildGuideToken(guide, timestamp)` and change its 3 calls in `mcp/tools/guides.ts`; verify `npm run typecheck` and `npm test -- src/mcp/tools/guides.test.ts` pass
- [x] 5.3 `isExecuted` and `markExecuted`: change to `({ client, tableName, timestamp })` in `migration-runner/migrations-table.ts`, `executor.ts`, and their tests; verify as described above, including `migrations-table.db.test.ts`
- [x] 5.4 `MigrationRunnerError`: change to `constructor({ message, code, originalError? })` and change its calls in `runner.ts`, `executor.ts`, and their tests; verify as described above
- [x] 5.5 `truncateTable`: change to `truncateTable({ client, tableName, keySchema })` in `utils/dynamodb-helpers.ts`, `scripts/seed-data.ts`, and the db tests; verify as described above
- [x] 5.6 `createTransactions` in `scripts/seed-data.ts`: change to `createTransactions({ userId, accountIds, categoryIds })`; verify `npm run typecheck` passes

## 6. Test Utilities

- [x] 6.1 In `mcp/tools/create-compound-transaction.test.ts`, change `fakeCreateCompoundTransactionServiceInput({}, legCount)` to `fakeCreateCompoundTransactionServiceInput()`; then remove the `legCount` parameter from the fake in `test-utils/services/transaction-service-fakes.ts` and always make 2 legs; verify `npm run typecheck` and `npm test -- src/mcp/tools/create-compound-transaction.test.ts` pass

## 7. Integration Check

- [x] 7.1 Check each signature from design.md; verify no function, method, or constructor outside framework callbacks has 3 or more parameters or an optional parameter that is not last
- [x] 7.2 In `backend/`, run `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise`; verify all pass

## Constitution Compliance

- **Test Strategy**: complies. The change adds no behavior, so the existing co-located tests check it, and each task changes the tests before the code
- **Backend Hexagonal Architecture**: complies. Ports change only their signatures
- **Backend Domain Entities**: complies. Task 4.1 keeps the invariant checks in the private constructor
- **Vendor Independence**: complies. Task 4.2 keeps the configuration in an environment variable, read in `src/dependencies/`
- **Code Quality Validation**: complies. Each task runs typecheck and its test files, and task 7.2 runs the full pipeline
- No violations
