# Tasks

Each task follows a red-green order: write or change the tests first, verify that they fail, then change the code and verify that they pass.

All paths are relative to `backend/src/`.

## 1. Service Method

- [x] 1.1 Add the type `CategoryWithKeywords` and the method `findManyWithKeywords` from design.md "Signature" to `ports/services/category-service.ts`, with a comment that only tests pass the limits, and add `findManyWithKeywords: vi.fn()` to `test-utils/services/category-service-mocks.ts`; verify `npm run typecheck` fails only in `services/category-service.ts`
- [x] 1.2 In `services/category-service.test.ts`, add a `findManyWithKeywords` describe block before `findMany`; move the keyword cases from `langchain/tools/get-categories.test.ts` ("when extracting keywords") and add these cases: it fails when the category repository throws, it returns an empty array without a transaction read when there are no categories, it uses the default lookback and keyword limit when the caller does not pass them, and it uses `lookbackDays` and `maxKeywordsPerCategory` when the caller passes them; follow the `testing` skill; verify the new tests fail
- [x] 1.3 Implement `findManyWithKeywords` in `services/category-service.ts` before `findMany`, as design.md "Implementation" describes, with the constants for the defaults; verify `npm test -- src/services/category-service.test.ts` passes

## 2. LangChain Tool and Wiring

- [x] 2.1 In `langchain/tools/get-categories.test.ts`, remove the keyword cases and `mockTransactionRepository`, and change the remaining cases to mock `findManyWithKeywords`: it passes `userId`, `scope`, and `today` from the context, it maps each category to the agent DTO with its keywords, and it returns the service failure; verify the tests fail
- [x] 2.2 In `langchain/tools/get-categories.ts`, call `findManyWithKeywords`, remove the keyword logic, the constants, and the `transactionRepository` dependency; verify `npm test -- src/langchain/tools/get-categories.test.ts` passes
- [x] 2.3 Remove the `transactionRepository` dependency from `langchain/tools/create-transaction-subagent.ts`, `langchain/agents/assistant-agent.ts`, `langchain/agents/create-transaction-agent.ts`, their tests, their eval tests, and the 2 agent factories in `dependencies/index.ts`; verify `npm run typecheck` passes and `grep -rn "repositories/" src/langchain` finds no match

## 3. Integration Check

- [x] 3.1 In `backend/`, run `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise`; verify all pass

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. Task 2.3 removes the last repository dependency from the LangChain code
- **Backend Services**: complies. Task 1.3 puts the keyword logic in the category service
- **Backend Port Interfaces**: complies. Task 1.1 adds the method to the port before the implementation
- **Result Pattern**: complies. Task 1.3 returns a Result from `findManyWithKeywords`
- **Test Strategy**: complies. Service tests with the mocked repository cover the keyword logic, and the tool tests use the mocked service
