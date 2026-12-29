# Tasks

All paths are relative to `backend/src/`, except where a path starts with `backend/`.
Run all commands in `backend/`.
Follow the `testing` skill for each test.
Decision 6 of `design.md` lists the test cases of each tool.

## 1. `avg` and `calculate`

- [x] 1.1 Add all `avg` and `calculate` cases to `mastra/tools/math.test.ts`, including `1/0` and `0/0`; verify the new cases fail because the tools do not exist, and the `sum` cases pass
- [x] 1.2 Add `avg` and `calculate` to `mastra/tools/math.ts` as decisions 3 and 4 describe; verify `npm test -- src/mastra/tools/math.test.ts` passes
- [x] 1.3 In `langchain/tools/math.test.ts`, change each expected `Result` of `avg` and `calculate` to the plain object, and add the `1/0` and `0/0` cases; verify these cases fail with the current tools
- [x] 1.4 In `langchain/tools/math.ts`, make `avg` and `calculate` from the Mastra tools; verify `npm test -- src/langchain/tools/math.test.ts` passes
- [x] 1.5 Add a case with decimal numbers for `avg` to both `math.test.ts` files; verify it fails because of the floating-point error
- [x] 1.6 In `mastra/tools/math.ts`, calculate `avg` with `bignumber` as decision 4 describes; verify the tests of both files pass

## 2. `create_account`

- [x] 2.1 Add `mastra/tools/create-account.test.ts` with all cases, and compare the full output, including `initialBalance`; verify it fails because the tool does not exist
- [x] 2.2 Add `mastra/tools/create-account.ts` as decision 2 describes, with the type `CreateAccountInput`; verify `npm test -- src/mastra/tools/create-account.test.ts` passes
- [x] 2.3 In `langchain/tools/create-account.test.ts`, change each expected `Result` to the plain object; verify these cases fail with the current tool
- [x] 2.4 In `langchain/tools/create-account.ts`, make the tool from the Mastra tool, and import `CreateAccountInput` from the Mastra tool file in the test; verify `npm test -- src/langchain/tools/create-account.test.ts` passes

## 3. `update_account`

- [x] 3.1 Add `mastra/tools/update-account.test.ts` with all cases, including the rejected `initialBalance`; verify it fails because the tool does not exist
- [x] 3.2 Add `mastra/tools/update-account.ts` as decision 2 describes, with the strict input schema and the type `UpdateAccountInput`; verify `npm test -- src/mastra/tools/update-account.test.ts` passes
- [x] 3.3 In `langchain/tools/update-account.test.ts`, change each expected `Result` to the plain object; verify these cases fail with the current tool
- [x] 3.4 In `langchain/tools/update-account.ts`, make the tool from the Mastra tool, and import `UpdateAccountInput` from the Mastra tool file in the test; verify `npm test -- src/langchain/tools/update-account.test.ts` passes

## 4. `create_category`

- [x] 4.1 Add `mastra/tools/create-category.test.ts` with all cases, except for the default `excludeFromReports`; verify it fails because the tool does not exist
- [x] 4.2 Add `mastra/tools/create-category.ts` as decision 2 describes, with the type `CreateCategoryInput`; verify `npm test -- src/mastra/tools/create-category.test.ts` passes
- [x] 4.3 In `langchain/tools/create-category.test.ts`, change each expected `Result` to the plain object; verify these cases fail with the current tool
- [x] 4.4 In `langchain/tools/create-category.ts`, make the tool from the Mastra tool; verify `npm test -- src/langchain/tools/create-category.test.ts` passes

## 5. `update_category`

- [x] 5.1 Add `mastra/tools/update-category.test.ts` with all cases, including an unknown input field; verify it fails because the tool does not exist
- [x] 5.2 Add `mastra/tools/update-category.ts` as decision 2 describes, with the strict input schema and the type `UpdateCategoryInput`; verify `npm test -- src/mastra/tools/update-category.test.ts` passes
- [x] 5.3 In `langchain/tools/update-category.test.ts`, change each expected `Result` to the plain object; verify these cases fail with the current tool
- [x] 5.4 In `langchain/tools/update-category.ts`, make the tool from the Mastra tool; verify `npm test -- src/langchain/tools/update-category.test.ts` passes

## 6. Removal of `withModelOutput`

Start this group only after groups 1 to 5 are complete.

- [x] 6.1 In `langchain/agents/message-extractors.test.ts`, use a tool that returns the plain output object instead of `withModelOutput`, and update the comment of the helper; verify `npm test -- src/langchain/agents/message-extractors.test.ts` passes with the same expected trace messages
- [x] 6.2 In `langchain/agents/assistant-agent.ts` and `langchain/agents/create-transaction-agent.ts`, pass `tools` directly to `createAgent`; verify `npm test -- src/langchain/agents` passes without a change to the agent tests
- [x] 6.3 Delete `langchain/tools/with-model-output.ts` and its test; verify `grep -rn "withModelOutput\|with-model-output" src` finds nothing, and `npm run typecheck` passes

## 7. Integration Check

- [x] 7.1 Compare the test cases of the six LangChain tools with the cases of their Mastra tools; verify each LangChain case has a Mastra case, except for the default `excludeFromReports`
- [x] 7.2 Compare the names, descriptions, and input schemas of the six tools with the `mastra` branch in the diff; verify they moved without changes
- [x] 7.3 Run `npm test`, `npm run typecheck`, `npm run format`, `npm run depcruise`, and `npm run build`; verify all pass
- [x] 7.4 Run `npm run test:evals -- src/langchain/agents/assistant-agent.eval.test.ts` with a real model; verify no case fails because a tool throws or returns wrong data

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The new tools are in `mastra/tools`, which Sheriff already checks, and they call only services
- **Result Pattern**: complies. The services still return a `Result`, and tasks 2.2, 3.2, 4.2, and 5.2 convert it at the boundary
- **Authentication & Authorization**: complies. Each tool that calls a service has a test for an invalid user ID, and the user ID comes only from the request context
- **Vendor Independence**: complies. No task adds a cloud service
- **Test Strategy**: complies. Each new test is next to its source file, and the tests change before the code
- **Code Quality Validation**: complies. Task 7.3 runs the full validation pipeline
- No violations
