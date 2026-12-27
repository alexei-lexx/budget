# Tasks

All paths are relative to `backend/src/`, except where a path starts with `backend/`.
Run all commands in `backend/`, except where a task says something different.
Follow the `testing` skill for each test.
Decision 8 of `design.md` lists the test cases of each tool.

## 1. Shared Request Context and `get_accounts`

- [x] 1.1 Add the missing cases to `mastra/tools/get-accounts.test.ts`: name, empty list, invalid scope, and active and archived accounts together with literal expected fields; verify `npm test -- src/mastra/tools/get-accounts.test.ts` passes with the current tool
- [x] 1.2 Move the schema with `userId` and its comment from `mastra/tools/get-accounts.ts` to `mastra/tools/request-context.ts`; verify `npm test -- src/mastra src/langchain/tools/get-accounts.test.ts` passes without a change to the tests

## 2. `sum`

- [x] 2.1 Add `mastra/tools/math.test.ts` with the `sum` cases; verify it fails because the tool does not exist
- [x] 2.2 Add `mastra/tools/math.ts` with `sum` as decision 5 describes; verify `npm test -- src/mastra/tools/math.test.ts` passes
- [x] 2.3 In `langchain/tools/math.test.ts`, change each expected `Result` of `sum` to the plain object; verify these cases fail with the current tool
- [x] 2.4 In `langchain/tools/math.ts`, make `sum` from the Mastra tool, and do not change `avg` and `calculate`; verify `npm test -- src/langchain/tools/math.test.ts` passes

## 3. `get_categories`

- [x] 3.1 Add `categoryDtoSchema` to `agent-dtos/category-dto.ts` and infer `CategoryDto` from it, as decision 3 describes; verify `npm test -- src/agent-dtos/category-dto.test.ts` passes without a change to the test, and `npm run typecheck` passes
- [x] 3.2 Add `mastra/tools/get-categories.test.ts` with all cases; verify it fails because the tool does not exist
- [x] 3.3 Add `mastra/tools/get-categories.ts`, which extends the shared request context schema with `today`; verify `npm test -- src/mastra/tools/get-categories.test.ts` passes
- [x] 3.4 In `langchain/tools/get-categories.test.ts`, change each expected `Result` to the plain object; verify these cases fail with the current tool
- [x] 3.5 In `langchain/tools/get-categories.ts`, make the tool from the Mastra tool; verify `npm test -- src/langchain/tools/get-categories.test.ts` passes

## 4. `get_transactions`

- [x] 4.1 Add `transactionDtoSchema` to `agent-dtos/transaction-dto.ts` and `transactionConnectionDtoSchema` to `agent-dtos/transaction-connection-dto.ts`, and infer both types, as decision 3 describes; verify `npm test -- src/agent-dtos src/mcp` passes without a change to the tests, and `npm run typecheck` passes
- [x] 4.2 Add `mastra/tools/get-transactions.test.ts` with all cases, including a page with a transfer and an empty page without `endCursor`; verify it fails because the tool does not exist
- [x] 4.3 Add `mastra/tools/get-transactions.ts`; verify `npm test -- src/mastra/tools/get-transactions.test.ts` passes
- [x] 4.4 In `langchain/tools/get-transactions.test.ts`, change each expected `Result` to the plain object; verify these cases fail with the current tool
- [x] 4.5 In `langchain/tools/get-transactions.ts`, make the tool from the Mastra tool; verify `npm test -- src/langchain/tools/get-transactions.test.ts` passes

## 5. `aggregate_transactions`

- [x] 5.1 Add `mastra/tools/aggregate-transactions.test.ts` with all cases, including one item for each `groupBy` value and `categoryId: null`; verify it fails because the tool does not exist
- [x] 5.2 Add `mastra/tools/aggregate-transactions.ts` with the output schema that decision 4 describes; verify `npm test -- src/mastra/tools/aggregate-transactions.test.ts` passes, and `npm run typecheck` fails while `month` is temporarily removed from the output schema
- [x] 5.3 In `langchain/tools/aggregate-transactions.test.ts`, change each expected `Result` to the plain object; verify these cases fail with the current tool
- [x] 5.4 In `langchain/tools/aggregate-transactions.ts`, make the tool from the Mastra tool; verify `npm test -- src/langchain/tools/aggregate-transactions.test.ts` passes

## 6. `create_transaction`

- [x] 6.1 Before the tool changes, add two cases to `langchain/tools/create-transaction.test.ts`: a service failure returns the failure, and an invalid input throws and does not call the service; verify `npm test -- src/langchain/tools/create-transaction.test.ts` passes with the current tool
- [x] 6.2 Add `mastra/tools/create-transaction.test.ts` with all cases, including a transaction with all possible optional fields and one without them; verify it fails because the tool does not exist
- [x] 6.3 Add `mastra/tools/create-transaction.ts` with the `name` parameter as decision 7 describes; verify `npm test -- src/mastra/tools/create-transaction.test.ts` passes
- [x] 6.4 In `langchain/tools/create-transaction.test.ts`, change each expected `Result` to the plain object, including the service failure case from task 6.1; verify these cases fail with the current tool
- [x] 6.5 In `langchain/tools/create-transaction.ts`, make the tool from the Mastra tool; move the type `CreateTransactionInput` to the Mastra tool file and change its import in the test; verify `npm test -- src/langchain` passes, and `git diff mastra -- src/langchain/agents` shows no change

## 7. Mastra Studio

- [x] 7.1 Register the five tools in `dependencies/mastra.ts`, with `CREATE_TRANSACTION_TOOL_NAME` as the name of `create_transaction`; in `backend/README.md`, describe that `get_categories` also needs `today` in "Request context"; verify with Playwright that Mastra Studio lists all six tools, that `get_categories` returns the categories of a user when the README steps are followed, and that it shows a validation error without `today`

## 8. Integration Check

- [x] 8.1 Compare the test cases of each LangChain tool with the cases of its Mastra tool, including `get_accounts`; verify each LangChain case has a Mastra case
- [x] 8.2 Compare the descriptions and input schemas of the five tools with the `mastra` branch in the diff; verify they moved without changes
- [x] 8.3 Run `npm test`, `npm run typecheck`, `npm run format`, `npm run depcruise`, and `npm run build`; verify all pass
- [x] 8.4 Run `npm run test:evals` with a real model; verify no case fails because of the code change

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The new tools are in `mastra/tools`, which Sheriff already checks, and task 7.1 puts the wiring in the composition root
- **Result Pattern**: complies. The services still return a `Result`, and tasks 3.3, 4.3, 5.2, and 6.3 convert it at the boundary
- **Authentication & Authorization**: complies. Each tool that calls a service has a test for an invalid user ID, and the user ID comes only from the request context
- **Vendor Independence**: complies. No task adds a cloud service
- **Test Strategy**: complies. Each new test is next to its source file, and the tests change before the code
- **Code Quality Validation**: complies. Task 8.3 runs the full validation pipeline
- No violations
