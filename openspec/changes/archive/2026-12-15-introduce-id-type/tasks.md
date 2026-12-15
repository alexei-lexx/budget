# Tasks

All paths are relative to `backend/src`. Vitest does not check types, so each group verifies with its tests. `npm run typecheck` passes only after group 7.

## 1. The `Id` type

- [x] 1.1 Write `types/id.test.ts` for `isId`, `toId`, `toIdOrUndefined`, `generateId`, and `InvalidIdError`, and verify that the tests fail because `types/id.ts` does not exist
  - `isId` returns `true` for a non-empty string and `false` for an empty string
  - `toId` returns the value unchanged, and throws `InvalidIdError` with the message "ID must not be empty" for an empty string
  - `toIdOrUndefined` returns `undefined` for `null` and `undefined`, returns the value for a non-empty string, and throws `InvalidIdError` for an empty string
  - `generateId` returns a non-empty ID, and two calls return different IDs
- [x] 1.2 Implement `types/id.ts` as design.md describes, and verify that `npm test -- src/types/id.test.ts` passes

## 2. User-facing error

- [x] 2.1 Write `services/user-facing-error.test.ts`, which checks that `isUserFacingError` returns `true` for `InvalidIdError`, `InvalidDateStringError`, `InvalidDateTimeStringError`, and `ModelError`, and `false` for a plain `Error`, and verify that the `InvalidIdError` case fails
- [x] 2.2 Add `InvalidIdError` to `UserFacingError` and `isUserFacingError`, and verify that `npm test -- src/services/user-facing-error.test.ts` passes

## 3. Models

- [x] 3.1 Type the ID fields of the data and input interfaces as `Id` in `account.ts`, `category.ts`, `chat-message.ts`, `telegram-bot.ts`, `transaction.ts`, `trend-preset.ts`, and `user.ts`, and verify that `npm test -- src/models` passes
- [x] 3.2 Type `idGenerator` as `() => Id` with `generateId` as the default in the model factories, make the fixed generators in the model tests return `toId("...")`, and type the `accountId` parameter of `Ledger.addDelta` as `Id`, and verify that `npm test -- src/models` passes
- [x] 3.3 Remove the "Chat message session ID is required" invariant and its test in `chat-message.test.ts`, and the "Compound transaction must include an id" invariant and its test in `transaction.test.ts`, and verify that `npm test -- src/models` passes
- [x] 3.4 Use `generateId()` for IDs in `test-utils/models/*-fakes.ts` and in the model tests, wrap literal IDs with `toId`, and verify that `npm test -- src/models` passes

## 4. Ports and repositories

- [x] 4.1 Type the ID parameters and fields as `Id` in the ports `account-repository.ts`, `category-repository.ts`, `chat-message-repository.ts`, `telegram-bot-repository.ts`, `transaction-repository.ts`, `trend-preset-repository.ts`, `user-repository.ts`, `agent-types.ts`, and `background-job-dispatcher.ts`
- [x] 4.2 Add `.transform(toId)` to every ID field in `repositories/schemas/*.ts`, after the existing `z.uuid()` or `z.string().min(1)`, and verify that `npm test -- src/repositories` passes
- [x] 4.3 Type the ID parameters as `Id` in the 7 Dyn repositories, and remove each `throw new RepositoryError("... ID is required")` check
- [x] 4.4 Remove the "ID is required" tests from the repository `*.db.test.ts` files, use `generateId()` or `toId` for IDs in the repository tests and in `test-utils/repositories/*-mocks.ts`, and verify that `npm test -- src/repositories` passes

## 5. Services

- [x] 5.1 Type the ID parameters, input fields, and result fields as `Id` in the 15 services that use IDs, and verify that `npm test -- src/services` passes
- [x] 5.2 Create IDs with `generateId()` for `transferId` in `TransferService`, `compoundTransactionId` in `TransactionService`, and the new `sessionId` in `AssistantChatService`, and with ``toId(`${botId}#${chatId}`)`` in `ProcessTelegramMessageService`, and verify that `npm test -- src/services` passes
- [x] 5.3 Remove the `if (!userId)` checks in `TelegramBotService` (4), `UserService` (2), `AssistantServiceImpl.call`, and `CreateTransactionFromTextServiceImpl.call`, remove their "User ID is required" tests, and verify that `npm test -- src/services` passes
- [x] 5.4 Use `generateId()` or `toId` for IDs in the service tests and in `test-utils/services/*`, and verify that `npm test -- src/services` passes

## 6. Inbound adapters

- [x] 6.1 Write a test in `graphql/server.test.ts` that runs `deleteAccount(id: "")` and expects a `BAD_USER_INPUT` error with the message "ID must not be empty", and verify that the test fails
- [x] 6.2 Add `InvalidIdError` to the `BAD_USER_INPUT` branch of `formatError` in `graphql/server.ts`, convert the IDs in all GraphQL resolvers with the conversion table in design.md, remove the 3 `GraphQLError("... ID is required")` checks, and verify that `npm test -- src/graphql/server.test.ts` passes
- [x] 6.3 Type the keys of `account-loader.ts` and `category-loader.ts` as `Id`, make `getUserId` in `create-context.ts` return `Id` without the empty-string fallbacks, and verify that `npm test -- src/graphql/dataloaders` passes
- [x] 6.4 Change the ID fields in the MCP tool input schemas to `z.uuid().transform(toId)`, type the ID parameters and `Tool<...>` inputs as `Id`, use `generateId()` in the MCP tests, and verify that `npm test -- src/mcp` passes
- [x] 6.5 Change `userId` in `langchain/agents/agent-context.ts` and the ID fields in the LangChain tool schemas to `z.uuid().transform(toId)`, use `generateId()` in the LangChain tests, and verify that `npm test -- src/langchain` passes
- [x] 6.6 Change `botId` and `userId` in the background job schema in `lambdas/background-job.ts` to `z.string().min(1).transform(toId)`, and verify that `npm run typecheck` reports no errors in this file, because no test covers the background job
- [x] 6.7 Type the IDs in `scripts/seed-data.ts` as `Id`, make `testId` in `test-utils/agent-evals.ts` return `toId(...)`, and verify that `npm run typecheck` reports no errors in these files

## 7. Integration check

- [x] 7.1 Search for `as Id` outside `types/id.ts`, and verify that there are no matches
- [x] 7.2 Search for "ID is required" in `backend/src`, and verify that there are no matches
- [x] 7.3 Run `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise` in `backend`, and verify that all of them pass
- [x] 7.4 Delete `test-utils/types/id-fakes.ts`, and verify that no file imports `fakeId` and that no model or service imports `randomUUID` for IDs

## Constitution Compliance

- **Test Strategy**: each group runs the tests next to the code it changes, and group 1 adds `types/id.test.ts`
- **Test-driven development**: groups 1, 2, and 6 write the failing test first
  - Groups 3, 4, and 5 change types only, so the type checker and the existing tests verify them
- **Input Validation**: group 6 converts IDs in the inbound adapters, and groups 4 and 5 remove only the checks that the `Id` type replaces
- **Database Record Hydration**: task 4.2 keeps the existing schema checks and adds the conversion
- **Code Quality Validation**: task 7.3 runs the full pipeline
- **Violations**: none
