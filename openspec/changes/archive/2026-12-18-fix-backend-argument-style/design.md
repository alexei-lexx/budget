# Design

## Context

See proposal.md - Why.

- `docs/code-style.md` has 3 rules for arguments
  - 0–2 arguments: positional
  - 3 or more arguments: keyword (object destructuring)
  - An optional argument that is not last: keyword
- The violations are in services, ports, one repository, one model, one provider, the migration runner, utilities, the seed script, and one test fake
- Each changed service method has 1–3 production callers in `graphql/resolvers/`, `mcp/tools/`, and `langchain/tools/`
- Service tests, tool tests, and resolver tests call the changed methods or check calls with `toHaveBeenCalledWith`
- The service mocks in `test-utils/services/` use `vi.fn()` without a typed signature, so the type checker does not see the old call shape in `toHaveBeenCalledWith`
- `dependencies/index.ts` already checks `BACKGROUND_JOB_FUNCTION_NAME` before it creates `LambdaBackgroundJobDispatcher`
- `LambdaBackgroundJobDispatcher` also reads `BACKGROUND_JOB_FUNCTION_NAME` and throws when it is empty
- Only one test calls `fakeCreateCompoundTransactionServiceInput` with `legCount`, and it gives the default value `2`

## Goals / Non-Goals

**Goals:**

- No function, method, or constructor in `backend/src` has 3 or more parameters
- No function, method, or constructor in `backend/src` has an optional parameter that is not last
- Callers and tests stay as readable as before

**Non-Goals:**

- Change functions with 1–2 parameters that already comply, except the service `getById` and `delete` methods
- Change functions whose signature a framework sets
- Add types for the new object parameters when an inline type is enough

## Decisions

### Count parameters in the signature

An object parameter counts as 1 parameter, whatever fields it holds.
`update({ id, userId, input })` has 1 parameter.
With this count, the rules need no test for whether an object is "one value" or "a group of arguments".

Alternative: count the fields of an object parameter as arguments.
Rejected, because the result depends on how the object is built, and the rules then give different answers for the same signature.

### Allow keyword arguments for 1–2 parameters

The rule for 3 or more parameters exists for readability.
With 1–2 parameters, positional and keyword arguments are equally readable.
Keyword arguments are more readable when the parameters have the same type, because the names show which value goes where.

The new text of the first rule in `docs/code-style.md`:

```markdown
- For functions and methods with 1–2 arguments, use positional or keyword arguments
  - Prefer keyword arguments when arguments have the same type
```

The other 2 rules do not change.

Alternative: keep the strict rule and allow exceptions for repository selectors and dependency factories.
Rejected, because about 25 more sites would change for no gain in readability.

### Use one object for service methods with 3 or more parameters

Public and private service methods with 3 or more parameters take one object with all parameters.
The object holds the existing types as they are, such as `input: UpdateAccountInput`.

| Method                                                    | New signature                                                                 |
| --------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `AccountService.update`                                   | `update({ id, userId, input })`                                               |
| `CategoryService.update`                                  | `update({ id, userId, input })`                                               |
| `TransactionService.update`                               | `update({ id, userId, input })`                                               |
| `TransferService.update`                                  | `update({ transferId, userId, input })`                                       |
| `TransactionService.findManyPaginated`                    | `findManyPaginated({ userId, pagination?, filters? })`                        |
| `TransactionService.computePatterns`                      | `computePatterns({ userId, type, limit?, sampleSize? })`                      |
| `TransactionService.searchDescriptions`                   | `searchDescriptions({ userId, searchText, limit?, sampleSize? })`             |
| `ByCategoryReportService.call`                            | `call({ userId, year, month, type })` with `month: number \| undefined`       |
| `AccountServiceImpl.isDuplicateName`                      | `isDuplicateName({ userId, name, excludeId? })`                               |
| `CategoryServiceImpl.isDuplicateName`                     | `isDuplicateName({ userId, name, excludeId? })`                               |
| `ByCategoryReportServiceImpl.calculateCurrencyBreakdowns` | `calculateCurrencyBreakdowns({ transactions, currencyTotals, amountGetter })` |
| `ExpenseTrendServiceImpl.subtractPeriods`                 | `subtractPeriods({ periodUnit, plainDate, nPeriods })`                        |

`ByCategoryReportService.call` keeps `month: number | undefined` instead of `month?: number`.
Each caller must give `month`, so a call cannot leave out the month by mistake.

Alternatives:

- Selector and data, such as `update({ id, userId }, input)`. Rejected, because the split differs from method to method, and one object is the same everywhere
- Subject and options, such as `computePatterns(userId, { type, limit, sampleSize })`. Rejected for the same reason

### Use one object for service `getById` and `delete`

`getById` and `delete` take 2 parameters of the type `Id`, so a call with swapped arguments passes the type check.
`update` of the same services takes one object with `id` and `userId`.
One object makes `getById`, `update`, and `delete` alike.

| Method                       | New signature                     |
| ---------------------------- | --------------------------------- |
| `AccountService.delete`      | `delete({ id, userId })`          |
| `CategoryService.delete`     | `delete({ id, userId })`          |
| `TransactionService.getById` | `getById({ id, userId })`         |
| `TransactionService.delete`  | `delete({ id, userId })`          |
| `TransferService.getById`    | `getById({ transferId, userId })` |
| `TransferService.delete`     | `delete({ transferId, userId })`  |

Other functions with 2 parameters of the same type do not change, such as `TrendPresetService.delete(userId, id)` and the private `validateAccount(accountId, userId)`.

Alternative: change all functions with 2 parameters of the same type.
Rejected, because most of them are private helpers with few callers, and the change then grows by about 20 functions.

### Use one object for other functions with 3 or more parameters

| Function                                          | New signature                                                  |
| ------------------------------------------------- | -------------------------------------------------------------- |
| `TransactionRepository.findManyByUserIdPaginated` | `findManyByUserIdPaginated({ userId, pagination?, filters? })` |
| `formatGraphQLError`                              | `formatGraphQLError({ formattedError, error, logger })`        |
| `isExecuted`                                      | `isExecuted({ client, tableName, timestamp })`                 |
| `markExecuted`                                    | `markExecuted({ client, tableName, timestamp })`               |
| `truncateTable`                                   | `truncateTable({ client, tableName, keySchema })`              |
| `createTransactions` in `scripts/seed-data.ts`    | `createTransactions({ userId, accountIds, categoryIds })`      |

The repository method breaks the selector pattern of the `backend-repository` skill, which puts identity fields in a selector and query modifiers in separate parameters.
With `pagination` and `filters` as separate optional parameters, the method breaks the rule for optional parameters that are not last.
One object complies with the code style and keeps the repository method and the service method alike.

Alternative for `formatGraphQLError`: a factory `createGraphQLErrorFormatter(logger)` that returns the Apollo `formatError` function.
Rejected, because it changes the structure of `graphql/server.ts` and its tests for a style fix.

Alternative for the migration helpers: a `MigrationsTable` class that holds the client and the table name.
Rejected, because it changes the structure of the migration runner for a style fix.

### Give `buildGuideToken` the guide

`buildGuideToken(name, instruction, timestamp)` becomes `buildGuideToken(guide, timestamp)`.
All 3 callers get `name` and `instruction` from the same `Guide`.
`Guide.token` calls `buildGuideToken(this, Date.now())`.
`verifyGuideTokens` calls `buildGuideToken(GUIDES[name], ...)`.

Alternative: `buildGuideToken({ name, instruction, timestamp })`.
Rejected, because the callers then take apart a `Guide` only to give its fields back.

### Use one object for the `Transaction` and `MigrationRunnerError` constructors

- `Transaction`: `constructor({ data, transientRelations?, skipInvariants? })`
  - `bumpVersion` no longer gives `undefined` for `transientRelations`
  - The type of `transientRelations` does not change
- `MigrationRunnerError`: `constructor({ message, code, originalError? })`
  - The public fields `code` and `originalError` do not change

Alternative for `Transaction`: `constructor(data, { transientRelations?, skipInvariants? } = {})`, which keeps `data` first like the other models.
Rejected in favor of one object, the same shape as the other changes.

Alternative for `MigrationRunnerError`: `constructor(message, { code, originalError? })`, which follows the built-in `Error(message, options)`.
Rejected for the same reason.

### Give `LambdaBackgroundJobDispatcher` a required function name

`constructor(backgroundJobFunctionName, lambdaClient?)` replaces `constructor(backgroundJobFunctionName?, lambdaClient?)`.
`dependencies/index.ts` reads `BACKGROUND_JOB_FUNCTION_NAME` and gives the value to the constructor.
The dispatcher no longer reads the environment and no longer throws for an empty name.
The test that expects this error is removed, because the type of the constructor now requires the name.

This follows the composition root pattern of `dependencies/index.ts`, which reads all other environment variables and gives the values to constructors.

Alternative: `constructor({ backgroundJobFunctionName?, lambdaClient? } = {})`.
Rejected, because the environment lookup in the provider stays hidden from the composition root.

### Remove `legCount` from the compound transaction fake

`fakeCreateCompoundTransactionServiceInput(overrides = {})` always makes 2 legs when `overrides.legs` is not given.
The one caller that gives `legCount` gives the default value, so it changes to `fakeCreateCompoundTransactionServiceInput()`.
The fake then has the same signature as `fakeCreateTransactionServiceInput(overrides)`.

Alternative: `fakeCreateCompoundTransactionServiceInput({ overrides, legCount } = {})`.
Rejected, because 10 callers then need an `overrides` key for a parameter that no caller needs.

## Risks / Trade-offs

- [A test checks a call with the old positional shape in `toHaveBeenCalledWith`, and the type checker does not see it] → Run the full test suite after each group of changes, because such a test fails at run time
- [An inline callback or a wrapper still gives positional arguments to a changed function] → `npm run typecheck` finds each call to a typed function
- [The change touches many files in one branch] → Make the changes in groups, by family, and run the validation pipeline after each group

## Migration Plan

No deployment steps.
The change does not touch stored data, the GraphQL schema, or the MCP tool inputs.

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. Ports change only their signatures, and dependencies keep their direction
- **Backend Port Interfaces**: complies. Callers still use the ports, not the classes
- **Backend Services**: complies. Services keep their interfaces and constructor dependencies
- **Backend Domain Entities**: complies. The `Transaction` constructor stays private and checks all invariants unless `skipInvariants` is set, as before
- **Vendor Independence**: complies. The background job dispatcher still gets its configuration from an environment variable, which `src/dependencies/` reads
- **Authentication & Authorization**: complies. Service and repository methods still require the user ID
- **Result Pattern**: complies. Return types do not change
- **Test Strategy**: complies. Tests stay co-located, and only their calls change
- **Code Quality Validation**: complies. The tasks run the full validation pipeline
- No violations
