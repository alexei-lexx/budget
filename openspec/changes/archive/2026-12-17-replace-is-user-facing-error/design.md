# Design

## Context

See proposal.md - Why for the 2 problems.
All paths below are relative to `backend/src/`.

### The 3 error handlers

| Adapter   | Handler                                                                       | Safe error               | Other error                                      |
| --------- | ----------------------------------------------------------------------------- | ------------------------ | ------------------------------------------------ |
| GraphQL   | `formatGraphQLError` in `graphql/server.ts`                                   | the message of the error | "Internal server error", `INTERNAL_SERVER_ERROR` |
| MCP       | the `catch` block of each tool in `mcp/server.ts`                             | the message of the error | "Failed to run <tool name>"                      |
| LangChain | `createToolUserFacingErrorMiddleware` in `langchain/tool-error-middleware.ts` | the message of the error | "Tool '<tool name>' failed unexpectedly."        |

For a safe error, `formatGraphQLError` sets one of 2 codes:

- `BAD_USER_INPUT` for the 3 `Invalid*Error` classes
- `BAD_REQUEST` for `ModelError`

Each handler writes an unsafe error to the log.
Other errors that the handlers treat separately (`GraphQLError`, LangChain input validation errors) are not part of this change.

### How services handle `ModelError`

A domain entity throws `ModelError` when an invariant breaks, for example an empty account name.
The services call the entity methods that user input can break inside `Result.try`, and return the message as a Result failure:

```ts
const accountResult = Result.try({
  try: () => Account.create(input),
  catch: (error) => {
    if (error instanceof ModelError) return error.message;
    throw error;
  },
});
if (Result.isFailure(accountResult)) return accountResult;
```

These services use this pattern: account, assistant-chat, category, telegram-bot, transaction, transfer, trend-preset, and user.
The adapters show a Result failure to the caller directly, without the error handler.
This follows the "Result Pattern" principle: services return validation errors and business rule violations as failures.

A thrown `ModelError` can still get to a handler from 2 sources:

- `Ledger` in `models/ledger.ts`
  - `transaction-service` and `transfer-service` call it outside `Result.try`
  - It throws only when the code has a bug or the stored data is corrupted, for example "Ledger lookup did not return account <id>"
- The entity constructor, through `fromPersistence()`
  - It checks the invariants again, so a corrupted stored record throws

Neither source is a mistake of the caller.

### Where the `Invalid*Error` classes come from

`toId()`, `toDateString()`, and `toDateTimeString()` in `types/` throw these errors when a string has a bad format.
Their callers:

- **Adapters, on caller input**: GraphQL resolvers, and the zod input schemas of MCP and LangChain tools
- **Repositories**: zod schemas such as `z.uuid().transform(toId)`, where zod checks the format before the transform, so the transform cannot fail
- **Models and services**: values that the system makes, such as `new Date().toISOString()`, which cannot fail

Thus, in practice, an `Invalid*Error` that gets to a handler comes from caller input.
This is a fact about the call sites, not about the error classes.

### History of `user-facing-error.ts`

Commit `ec39112e` (#826) moved the function from `utils/errors.ts` to `services/user-facing-error.ts`.
The commit gives 2 reasons:

- Keep the shared utilities free of domain dependencies, because the function imports `ModelError` from `models/`
- Let the application layer decide which errors are safe to show

Today no file in `utils/` imports another project file.

## Goals / Non-Goals

**Goals:**

- Remove all imports of `services/user-facing-error.ts` from the adapters
- Show the caller only the messages of bad-input errors
- Keep the messages and codes that callers get for a bad ID, date, or date-time

**Non-Goals:**

- Change the error classes in `types/`
- Change how services handle `ModelError`
- Rename `createToolUserFacingErrorMiddleware`, because it also shows input validation errors, not only bad-input errors
- Change the imports of `services/date-range-policy.ts`

## Decisions

### A function, not a base class

`isBadInputError(error)` checks the 3 classes with `instanceof`.

Alternative: a shared base class, for example `BadInputError`, that the 3 `Invalid*Error` classes extend.
Rejected:

- The 3 classes belong to 3 value types (`Id`, `DateString`, `DateTimeString`) that do not know about each other, and a base class would join them
- A base class would say that each instance is caller input, but the same errors can come from repositories, models, or services
- Only the error handlers make the assumption "an `Invalid*Error` that gets here comes from caller input", so the check belongs with the handlers, not with the error classes

### The name `isBadInputError`

- GraphQL already marks these 3 errors with `BAD_USER_INPUT`, which Apollo defines as "an invalid value for a field argument"
- Apollo uses `BAD_REQUEST` for a request that the server cannot parse, for example a malformed body, so "bad request" would be wrong
- "Request" is an HTTP word, but MCP and LangChain tools get arguments, so "input" fits all 3 adapters
- The name does not say "user", because the function checks the error, not its source

### The file `utils/is-bad-input-error.ts`

The function is a shared helper for 3 adapters.
It imports only the 3 error classes from `types/`.

Alternatives:

- **`services/`**: rejected. It is the current location. `services/` holds the service implementations, and adapters must not import them. No service calls the function
- **`ports/services/`**: rejected. A port is a contract that a service offers. No service throws these errors or uses the function
- **`types/`**: rejected. Each file in `types/` defines one value type and its own error. This function is not a value type, and it would make one file in `types/` depend on 3 others
- **One copy in each adapter**: rejected. The 3 copies would be the same, and they could become different over time

This is the first file in `utils/` that imports another project file.
The reason in #826 to keep `utils/` free of domain dependencies still holds: `types/` holds shared value types, not domain entities, and the function does not import `models/`.

### A thrown `ModelError` is an unexpected error

The 3 handlers treat a thrown `ModelError` like any other unexpected error: they write it to the log and show a generic message.
See "How services handle `ModelError`": a thrown `ModelError` that gets to a handler comes from a bug or corrupted data.
Its message can contain internal details, such as an account ID from `Ledger`.

Alternative: keep `ModelError` in the check as a safety net, for a service method that forgets `Result.try`.
Rejected: the caller would see internal messages, and the bug would stay hidden because the handler does not write safe errors to the log.

### GraphQL error codes

`formatGraphQLError` loses its `BAD_REQUEST` branch.
`isBadInputError` is a type predicate for the 3 classes, so the handler can read `error.message` and set `BAD_USER_INPUT` without a second `instanceof` check.

## Risks / Trade-offs

- [A new service method calls an entity outside `Result.try`] → The caller gets a generic message in place of the reason. The handler writes the error to the log, so the bug is visible. Service tests check the failure Results
- [A repository transform throws an `Invalid*Error` for a corrupted record] → The caller would see it as bad input. Zod checks the format before the transform, so this cannot happen with the current schemas
- [GraphQL clients that read `BAD_REQUEST`] → The frontend does not read this code. Only internal errors used it in `formatGraphQLError`

## Migration Plan

No data or infrastructure change.
Deploy with the next backend release.
To roll back, revert the commit.

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The adapters stop importing `services/user-facing-error.ts`. The imports of `services/date-range-policy.ts` stay, out of scope
- **Backend Port Interfaces**: complies. The adapters do not depend on a service implementation for error checks
- **Result Pattern**: complies. The design relies on the services to return domain failures as Results
- **Test Strategy**: complies. The function and the 3 handlers have co-located tests
- No violations
