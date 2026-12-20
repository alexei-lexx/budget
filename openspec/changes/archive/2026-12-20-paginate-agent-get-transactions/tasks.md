# Tasks

All code paths below are relative to `backend/`.

## 1. Main Spec Cleanup

- [x] 1.1 Delete the scenario "Date range exceeding the limit is rejected" under "List Transactions via MCP" in `openspec/specs/mcp-server/spec.md`, keep the scenario with the same name under `aggregate_transactions`, and verify that `grep -n "Date range exceeding the limit is rejected" openspec/specs/mcp-server/spec.md` shows only the `aggregate_transactions` scenario
- [x] 1.2 Delete the scenario "Transaction queries are capped at 365 days" in `openspec/specs/assistant/spec.md` and verify that `openspec validate paginate-agent-get-transactions --strict` passes

## 2. Doubled Reads in `paginateQuery`

- [x] 2.1 Rewrite all tests in `src/repositories/dyn-base-repository.db.test.ts` to use a real database and check only results, not `Limit` values or the number of calls:
  - A selective filter that needs more than one call returns a full page
  - The result holds at most `pageSize` items when the last call reads more matches than needed
  - `hasNextPage` is true when items were cut off, also when DynamoDB returns no `LastEvaluatedKey`
  - `hasNextPage` is false when no items were cut off and DynamoDB returns no `LastEvaluatedKey`
  - A call without `pageSize` returns all items
  - The existing cases: hydrated items, empty result, and Zod errors
- [x] 2.2 In `src/repositories/dyn-transaction-repository.db.test.ts`:
  - Rename the cut-off test to "returns items dropped from full page on next page"
  - Write its comment as what the data sets up, not as the reads of the loop
  - Add a test with more than one item on the same date at the cut
- [x] 2.3 In `paginateQuery`, replace `previousLimit` with `readLimit` as described in design.md - Decision 6, and verify that `npm run test:db` passes

## 3. MCP `get_transactions` Tool

- [x] 3.1 Change `src/mcp/tools/get-transactions.test.ts` and verify that the new tests fail:
  - Mock `transactionService.findManyPaginated` instead of the repository
  - The tool calls `findManyPaginated` with `first: MAX_PAGE_SIZE`, `after`, and the filters of the input
  - The output is `{ transactions, pageInfo: { hasNextPage, endCursor } }`, with no `hasPreviousPage` and no `startCursor`
  - `endCursor` is absent on an empty page
  - A date range longer than 365 days is accepted
  - An empty `after` is rejected by the input schema
  - A service failure becomes the failure of the tool
  - Remove the test of the 365-day limit
- [x] 3.2 Change `src/mcp/tools/get-transactions.ts`:
  - Use `transactionService` instead of `transactionRepository`
  - Add `after: z.string().min(1).optional()` to the input schema
  - Remove the call to `validateDateRange` and the reference to `MAX_DATE_RANGE_DAYS`
  - Write the tool description as in design.md - Decision 5
  - Verify that the tests of 3.1 pass
- [x] 3.3 Remove `transactionRepository` from `McpServerDependencies` in `src/mcp/server.ts` and from `resolveMcpServerFactory` in `src/dependencies/index.ts`, pass `transactionService` to `createGetTransactionsTool`, update `src/mcp/server.test.ts`, and verify that `npm run typecheck` passes and the `server.test.ts` tests pass

## 4. LangChain `get_transactions` Tool

- [x] 4.1 Change `src/langchain/tools/get-transactions.test.ts` with the same cases as 3.1, and verify that the new tests fail
- [x] 4.2 Change `src/langchain/tools/get-transactions.ts` with the same changes as 3.2, and verify that the tests of 4.1 pass
- [x] 4.3 Pass `transactionService` to `createGetTransactionsTool` in `src/langchain/agents/assistant-agent.ts` and `src/langchain/agents/create-transaction-agent.ts`, keep `transactionRepository` for the other tools, and verify that `npm run typecheck` passes and the agent tests pass

## 5. Integration Checks

- [x] 5.1 Verify that `npm run typecheck`, `npm run lint`, and `npm test` pass in `backend/`
- [x] 5.2 Run `npm run test:evals` for `src/langchain/agents/assistant-agent.eval.test.ts` and `src/langchain/agents/create-transaction-agent.eval.test.ts`, and verify that they pass
- [x] 5.3 Verify that `openspec validate paginate-agent-get-transactions --strict` passes

## 6. Review Fixes

- [x] 6.1 Add `src/agent-dtos/transaction-connection-dto.ts` and its test as described in design.md - Decision 2, use it in both tools, move the mapping tests from the tool tests to the DTO test, and keep one test in each tool test that checks the mapped output
- [x] 6.2 Move `fakeTransactionConnection` to `src/test-utils/services/transaction-service-fakes.ts`, type it as `TransactionServiceConnection`, and delete `src/test-utils/repositories/transaction-repository-fakes.ts`
- [x] 6.3 In both tool tests:
  - Start each failure test name with `fails`
  - Use `"Something went wrong"` as the error message
  - Use a valid date range in the test of a service failure
  - Use different `startCursor` and `endCursor` values
  - Check the empty page with `toEqual`, not with a JSON round trip
- [x] 6.4 End each sentence comment that the change adds with a period

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. Groups 3 and 4 make both tools call only the transaction service
- **Backend Port Interfaces**: complies. No port changes
- **Backend Repositories**: complies. The doubled read stays in the DynamoDB adapter
- **Result Pattern**: complies. The tools return the Result of `findManyPaginated`
- **Input Validation**: complies. The input schemas check `after`, and the service checks the date order
- **Test Strategy**: complies. Tests come first in each group. Repository tests use a real database, and tool tests use service mocks
- **Vendor Independence**: complies. The change in `paginateQuery` is inside the DynamoDB adapter
- No violations
