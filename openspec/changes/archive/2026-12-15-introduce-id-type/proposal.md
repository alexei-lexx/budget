# Proposal

## Why

The backend types all IDs as `string`, because TypeScript has no type for a non-empty string. Each layer must then check for empty IDs again, and most layers do not: an empty ID from GraphQL reaches a repository and causes an "Internal server error".

The `DateString` branded type already solves the same problem for dates. A value is checked once where it enters the backend, and the type carries the proof through all other layers.

## What Changes

- Add the branded type `Id` for IDs, with the rule that an ID is never empty, and add `isId`, `toId`, `toIdOrUndefined`, `generateId`, and `InvalidIdError`
- Make `InvalidIdError` a user-facing error, which GraphQL returns as `BAD_USER_INPUT`
- Type all IDs as `Id` in models, ports, repositories, services, and inbound adapters
- Include IDs that do not belong to an entity: `transferId`, `compoundTransactionId`, and `sessionId`
- Convert strings to `Id` where they enter the backend: GraphQL resolvers, MCP and LangChain input schemas, the agent context, the background job payload, and repository record schemas
- Remove the empty-ID checks that the type makes unnecessary:
  - 8 `userId` checks in services
  - The "X ID is required" checks in repositories
  - The 3 "X ID is required" checks in GraphQL resolvers
  - The "session ID is required" invariant in the chat message model
  - The "Compound transaction must include an id" invariant in the transaction model
- Keep the UUID checks in repository, MCP, and LangChain schemas
- Keep output types, such as agent DTOs and GraphQL embedded types, as `string`

**Behavior change**: a GraphQL request with an empty ID gets a `BAD_USER_INPUT` error with the `InvalidIdError` message. Before, it got "Internal server error" or a resolver-specific message, such as "Account ID is required".

**Out of scope**:

- A UUID format rule in `Id`
- Per-entity ID types, such as `AccountId` or `UserId`
- Secrets and tokens that are not IDs: `mcpToken`, `webhookSecret`, and the bot token
- The OAuth `clientId` in JWT authentication
- The cursor data in transaction pagination

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. No spec describes empty IDs, so the change sets `skip_specs: true`.

## Impact

- **New code**: `backend/src/types/id.ts`
- **Changed code**: about 290 ID declarations in models, ports, repositories, services, GraphQL, MCP, LangChain, lambdas, and scripts
- **Tests**: most service and repository tests change their ID fixtures to `Id`
- **Removed tests**: the 26 tests that check the "ID is required" messages
- **GraphQL schema**: no change
- **Database**: no change and no migration
- **Frontend**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: `Id` lives in `src/types`, as `DateString` does, so all layers can use it without new dependencies
- **Input Validation**: the inbound adapters convert IDs with `toId`, the same way they use `toDateString`
  - Services keep self-validation, because a service parameter of type `Id` cannot be empty
  - Repositories keep their parameter presence checks in the form of the `Id` type
- **Database Record Hydration**: repository schemas keep `z.uuid()` and add `.transform(toId)`
- **Result Pattern**: no change to service return types
  - `InvalidIdError` is thrown, the same as `InvalidDateStringError`, because it comes from an adapter before any service call
- **Schema-Driven Development**: no GraphQL schema change
- **Test Strategy**: tests stay next to the code, and `types/id.test.ts` tests the new type
- **Code Quality Validation**: the tasks end with `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise`
- **Violations**: none
