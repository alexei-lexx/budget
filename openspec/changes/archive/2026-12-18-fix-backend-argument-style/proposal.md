# Proposal

## Why

`docs/code-style.md` requires keyword arguments for functions with 3 or more arguments and for functions with an optional argument that is not last.
About 30 functions, methods, and constructors in `backend/src` do not follow these rules.
The rule for 0–2 arguments also forbids keyword arguments, but keyword arguments are as readable as positional ones and more readable when the arguments have the same type.

## What Changes

- Change `docs/code-style.md`
  - Allow positional or keyword arguments for 1–2 arguments
  - Prefer keyword arguments when the arguments have the same type
- Change service methods with 3 or more arguments to take one object
  - `update` of `AccountService`, `CategoryService`, `TransactionService`, and `TransferService`
  - `TransactionService.findManyPaginated`, `computePatterns`, and `searchDescriptions`
  - `ByCategoryReportService.call`
  - Private methods: `isDuplicateName` (2 services), `calculateCurrencyBreakdowns`, `subtractPeriods`
- Change service `getById` and `delete` methods to take one object, because both arguments have the type `Id`
  - `delete` of `AccountService` and `CategoryService`
  - `getById` and `delete` of `TransactionService` and `TransferService`
- Change `TransactionRepository.findManyByUserIdPaginated` to take one object
- Change plain functions with 3 arguments to take one object
  - `formatGraphQLError`
  - `isExecuted`, `markExecuted`, `truncateTable`
  - `createTransactions` in the seed script
- Change `buildGuideToken(name, instruction, timestamp)` to `buildGuideToken(guide, timestamp)`
- Change constructors
  - `Transaction` takes one object
  - `MigrationRunnerError` takes one object
  - `LambdaBackgroundJobDispatcher` takes a required function name and an optional Lambda client
  - `dependencies/index.ts` reads `BACKGROUND_JOB_FUNCTION_NAME` and gives it to the `LambdaBackgroundJobDispatcher` constructor
- Remove the `legCount` parameter from the `fakeCreateCompoundTransactionServiceInput` test fake
- Change all callers and tests of the changed signatures

Out of scope:

- Functions with 1–2 arguments that take an object, such as repository selectors, tool factories, and `verifyGuideTokens`
- Other functions with 2 arguments of the same type, such as `TrendPresetService.delete` and `validateAccount`
- Functions whose signature a framework sets, such as GraphQL resolvers, LangChain callbacks, and inline callbacks
- The `sampleSize` parameter of `computePatterns` and `searchDescriptions`, which only tests use
- Changes to behavior, names, or return types

## Capabilities

### New Capabilities

None. The change makes the code follow the code style.

### Modified Capabilities

None. No behavior changes.
The change sets `skip_specs: true`.

## Impact

- **Docs**: `docs/code-style.md` ("Function and Method Arguments" section)
- **Ports**: `ports/services/` (5 files) and `ports/repositories/transaction-repository.ts`
- **Services**: 6 service files and their tests
- **Models**: `models/transaction.ts`
- **Repositories**: `dyn-transaction-repository.ts`
- **Providers**: `lambda-background-job-dispatcher.ts` and its test
- **Dependencies**: `dependencies/index.ts`
- **Adapters**: GraphQL resolvers, `graphql/server.ts`, MCP and LangChain tools that call the changed service methods
- **Migration runner**: `migrations-table.ts`, `executor.ts`, `runner.ts`, `migration-runner-error.ts`, and their tests
- **Utilities and scripts**: `utils/dynamodb-helpers.ts`, `scripts/seed-data.ts`, repository db tests that call `truncateTable`
- **Test utilities**: `test-utils/services/transaction-service-fakes.ts` and service mocks
- **GraphQL API, MCP API, frontend code**: no change
- **Production**: no data impact

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. Ports change their signatures but stay in `src/ports/`, and dependencies keep their direction
- **Backend Services**: complies. Services keep their interfaces and their constructor dependencies
- **Backend Domain Entities**: complies. The `Transaction` constructor stays private and still checks all invariants
- **Vendor Independence**: complies. The background job dispatcher still reads its configuration from an environment variable, now in `src/dependencies/`
- **Authentication & Authorization**: complies. Service and repository methods still require the user ID
- **Result Pattern**: complies. Return types do not change
- **Test Strategy**: complies. Tests stay co-located, and only their calls change
- **Code Quality Validation**: complies. The tasks run the full validation pipeline
- No violations
