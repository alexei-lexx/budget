# Design

## Context

See proposal.md - Why.

Current state:

- `types/date-string.ts` defines the branded type `DateString` with `isDateString`, `toDateString`, `toDateStringOrUndefined`, and `InvalidDateStringError`
- Inbound adapters convert dates with `toDateString`, and repository schemas use `.transform(toDateString)`
- Models create IDs with `randomUUID`, and `TransferService` and `TransactionService` create `transferId` and `compoundTransactionId` with `randomUUID`
- Repository schemas check every ID with `z.uuid()`, except the Telegram bot `userId` and the chat message `sessionId`, which use `z.string().min(1)`
- MCP and LangChain input schemas check IDs with `z.uuid()`
- GraphQL resolvers get IDs as plain strings from the `ID` scalar
- The authenticated user ID comes from the `User` model, which the repository loads
- The chat message `sessionId` is a UUID, or `${botId}#${chatId}` for Telegram messages
- Empty-ID checks exist in 8 service methods, in most repository methods, in 3 GraphQL resolvers, and in the `ChatMessage` model

## Goals / Non-Goals

**Goals:**

- Make an empty ID impossible after the point where it enters the backend
- Keep the runtime behavior the same, except for the error that an empty ID causes
- Follow the `DateString` pattern, so that both branded types work the same way

**Non-Goals:**

- Change the ID format or how IDs are stored
- Reject IDs that contain only whitespace
- Prevent swapped ID arguments, such as `delete(userId, id)` against `delete(id, userId)`

## Decisions

### One `Id` type with the "not empty" rule

`Id` is a non-empty string. The UUID format is how IDs are created today, not what an ID is.

Alternatives considered:

- **Per-entity types**, such as `AccountId` and `UserId`: they also catch swapped arguments, but they need 7 or more types and an entity choice at each conversion point
  - A later change can add them as subtypes, for example `type AccountId = Id & { readonly __entity: "Account" }`, because a subtype stays assignable to `Id`
- **A UUID rule**: it repeats the UUID checks that repository, MCP, and LangChain schemas already do, and it breaks about 180 test fixtures with non-UUID IDs, such as `"account-1"`
- **Empty-ID checks in each service**: each method needs a check and a test, and a typed parameter makes the checks dead code

### The `types/id.ts` module

```ts
export class InvalidIdError extends Error {
  constructor() {
    super("ID must not be empty");
    this.name = "InvalidIdError";
  }
}

export type Id = string & { readonly __brand: unique symbol };

export function isId(value: string): value is Id;
export function toId(value: string): Id; // throws InvalidIdError
export function toIdOrUndefined(
  value: string | null | undefined,
): Id | undefined;
export function generateId(): Id; // toId(randomUUID())
```

- The shape is the same as `date-string.ts`
- `toIdOrUndefined` maps `null` and `undefined` to `undefined`, and converts all other values with `toId`
  - It has 4 callers, all in GraphQL resolvers where `?? undefined` is used today: `CreateTransactionInput.categoryId`, `UpdateTransactionInput.accountId`, and `UpdateTransferInput.fromAccountId` and `toAccountId`
  - `UpdateTransactionInput.categoryId` keeps `null` and converts other values with `toId`
- `generateId` creates a new random ID, and it is the only place that chooses the ID format
- `types/id.ts` imports `randomUUID` from `node:crypto`, which is a Node built-in
- Only `isId`, `toId`, and `generateId` create an `Id`
  - Code outside `types/id.ts` does not use `as Id`

### Error handling

- `isUserFacingError` includes `InvalidIdError`
- GraphQL `formatError` returns `InvalidIdError` as `BAD_USER_INPUT`, together with the date errors
- The MCP server already returns the message of a user-facing error, so it needs no change

### Conversion points

| Entry point                                                             | Conversion                                                                                                    |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| GraphQL resolver arguments                                              | `toId(args.id)` and `toId(input.accountId)`                                                                   |
| GraphQL optional inputs, where `null` means "not set"                   | `toIdOrUndefined(input.accountId)`                                                                            |
| GraphQL `UpdateTransactionInput.categoryId`, where `null` means "clear" | `null` stays `null`, other values go through `toId`                                                           |
| GraphQL ID lists                                                        | `input.categoryIds?.map(toId)`                                                                                |
| GraphQL `AssistantInput.sessionId`                                      | An empty string becomes `undefined`, as today, and other values go through `toId`                             |
| Authenticated user                                                      | No conversion, because `user.id` comes from the `User` model                                                  |
| MCP and LangChain input schemas                                         | `z.uuid().transform(toId)`                                                                                    |
| MCP and LangChain ID list filters, which have no UUID check today       | `z.string().min(1).transform(toId)`, so that `toId` cannot throw inside the schema                            |
| Agent context                                                           | `userId: z.uuid().transform(toId)`                                                                            |
| Background job payload                                                  | `z.string().min(1).transform(toId)` for `botId` and `userId`                                                  |
| Repository record schemas                                               | `.transform(toId)` after the existing `z.uuid()` or `z.string().min(1)`                                       |
| Model factories                                                         | `idGenerator?: () => Id`, with `generateId` as the default                                                    |
| Services that create IDs                                                | `generateId()`                                                                                                |
| Telegram session ID                                                     | ``toId(`${botId}#${chatId}`)``                                                                                |
| Agent tool output in `CreateTransactionFromTextService`                 | `z.string().min(1).transform(toId)`                                                                           |
| Seed script                                                             | No conversion, because the IDs come from `user.id` and the created entities, so the script types them as `Id` |

In zod 4.6.7, a transform does not run when an earlier check fails. A test confirmed this for `z.uuid()` and `z.string().min(1)`. So `toId` never throws inside a schema, and an invalid ID still gives a zod validation error.

### Types that stay `string`

- Output types, such as agent DTOs, GraphQL embedded types, and GraphQL generated types, because `Id` is assignable to `string`
- Secrets and tokens: `mcpToken`, `webhookSecret`, and the bot token
- The OAuth `clientId` in `auth/jwt-auth.ts`
- The cursor data in transaction pagination

### Removed checks

The `Id` type makes these checks unreachable, in the same way as `DateString` made date checks unnecessary:

- `if (!userId)` in `TelegramBotService` (4), `UserService` (2), `AssistantServiceImpl.call`, and `CreateTransactionFromTextServiceImpl.call`
- `throw new RepositoryError("... ID is required")` in all Dyn repositories
- `throw new GraphQLError("... ID is required")` in the account, category, and transaction resolvers
- The "Chat message session ID is required" invariant in `ChatMessage`
- The "Compound transaction must include an id" invariant in `Transaction`
- The `return ""` fallbacks in `getUserId` in `graphql/create-context.ts`
  - `getUserId` returns `Id`, and the auth error of `getAuthenticatedUser` goes to the DataLoader
  - Before, the empty user ID caused a repository error, and the field got "Internal server error"

### Test fixtures

- Tests use `generateId()` for random IDs instead of `faker.string.uuid()`
- Tests that pass a fixed `idGenerator` return `toId("...")`
- Tests wrap literal IDs, such as `"user-1"`, with `toId`
- Secrets and tokens in tests keep `faker.string.uuid()`
- The 26 tests that check "ID is required" messages are removed

### Order of work

The work goes from the core outward: `types`, models, ports, repositories, services, inbound adapters, and scripts. Vitest does not check types, so tests can run after each step. `npm run typecheck` passes only after the last step.

## Risks / Trade-offs

- [The diff touches about 290 declarations and most test files] → The changes are mechanical, and the type checker finds every missed place
- [An `as Id` cast skips the check] → A final task searches for `as Id` outside `types/id.ts`
- [An ID with only whitespace passes] → The lookup finds nothing, and the service returns its usual "not found" failure
- [A resolver forgets to convert an ID] → Service parameters require `Id`, so the type checker reports the missing conversion
- [The error message for an empty GraphQL ID changes] → The frontend never sends empty IDs, and no spec describes the old messages

## Migration Plan

- No data migration, because stored IDs do not change
- Deploy as usual
- Roll back by reverting the commit

## Constitution Compliance

- **Backend Hexagonal Architecture**: `Id` lives in `src/types`, which all layers already use for `DateString`
- **Input Validation**:
  - GraphQL resolvers add minimal parsing with `toId`, which the GraphQL layer rules allow
  - Services keep self-validation, because a parameter of type `Id` cannot be empty
  - Repositories keep the parameter presence check in the form of the `Id` type
- **Database Record Hydration**: repository schemas keep `z.uuid()` and add `.transform(toId)`
- **Result Pattern**: service return types do not change
  - `InvalidIdError` is thrown in adapters before any service call, the same as `InvalidDateStringError`
- **Backend Domain Entities**: models keep their invariants, except the session ID and compound transaction ID checks that the type replaces
- **Test Strategy**: `types/id.test.ts` sits next to `types/id.ts`
- **Violations**: none
