# Tasks

All paths are relative to `backend/src/`.

## 1. Helper

- [x] 1.1 Write `utils/is-bad-input-error.test.ts`: `isBadInputError` returns `true` for `InvalidIdError`, `InvalidDateStringError`, and `InvalidDateTimeStringError`, and `false` for `ModelError` and a plain `Error`; verify the test fails because the module does not exist
- [x] 1.2 Add `utils/is-bad-input-error.ts` with `isBadInputError(error: unknown): error is InvalidIdError | InvalidDateStringError | InvalidDateTimeStringError`; verify the test from 1.1 passes

## 2. GraphQL

- [x] 2.1 In `graphql/server.test.ts`, replace "returns BAD_REQUEST for ModelError" with a test that expects `INTERNAL_SERVER_ERROR`, the message "Internal server error", and a `logger.error` call for a `ModelError`; verify the new test fails
- [x] 2.2 In `formatGraphQLError` in `graphql/server.ts`, use `isBadInputError` in place of `isUserFacingError`, and remove the `BAD_REQUEST` branch and the inner `instanceof` checks; verify all tests in `graphql/server.test.ts` pass

## 3. MCP

- [x] 3.1 In `mcp/server.test.ts`, add 2 tests that call a tool through the MCP client while a service mock rejects: an `InvalidIdError` gives an error result with its message, and a `ModelError` gives an error result with "Failed to run <tool name>" and a `logger.error` call; verify the `ModelError` test fails
- [x] 3.2 In the tool `catch` block in `mcp/server.ts`, use `isBadInputError` in place of `isUserFacingError`, and update the comment above it; verify all tests in `mcp/server.test.ts` pass

## 4. LangChain

- [x] 4.1 In `langchain/tool-error-middleware.test.ts`, remove `ModelError` from the errors that give their own message, add `InvalidIdError` to them, and add a test that a `ModelError` gives "Tool '<tool name>' failed unexpectedly." and a `logger.error` call; use a bad-input error in the test that dispatches the tool error event with the original message; verify the `ModelError` test fails
- [x] 4.2 In `langchain/tool-error-middleware.ts`, use `isBadInputError` in place of `isUserFacingError`, and update the comment above the middleware; verify all tests in `langchain/tool-error-middleware.test.ts` pass
- [x] 4.3 In `langchain/agents/assistant-agent.test.ts`, use an `InvalidIdError` in place of a `ModelError` in the test that expects the original tool error message; verify all tests in the file pass

## 5. Removal

- [x] 5.1 Remove `services/user-facing-error.ts` and `services/user-facing-error.test.ts`; verify `git grep -n -E "isUserFacingError|user-facing-error" -- backend/src` gives no results

## 6. Integration

- [x] 6.1 In `backend/`, run `npm run format`, `npm run typecheck`, `npm run depcruise`, and `npm test`; verify all pass

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. After task 5.1, no adapter imports `services/user-facing-error.ts`
- **Backend Port Interfaces**: complies. The adapters import the helper from `utils/`
- **Result Pattern**: complies. No service changes
- **Test Strategy**: complies. Each group writes its tests first, and each test is co-located with its code
- **Code Quality Validation**: complies. Task 6.1 runs the validation pipeline
- No violations
