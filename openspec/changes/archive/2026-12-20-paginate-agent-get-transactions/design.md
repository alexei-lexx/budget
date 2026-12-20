# Design

## Context

See proposal.md - Why.
All paths below are relative to `backend/src/`.

### Current flow

```
get_transactions tool (MCP / LangChain)
  --> validateDateRange (start <= end, max 365 days)
  --> transactionRepository.findManyByUserId
        --> paginateQuery(pageSize = undefined)   all rows in the range
```

GraphQL already uses the paginated read:

```
Query.transactions
  --> transactionService.findManyPaginated
        +-- page size check (1..100)
        +-- validateDateOrder                  -> Result.fail on start > end
        +-- transactionRepository.findManyByUserIdPaginated
              +-- decodeCursor(after)          -> throws RepositoryError
              +-- paginateQuery(pageSize = first)
```

- `paginateQuery` in `repositories/dyn-base-repository.ts` calls itself until it has `pageSize` items or DynamoDB has no more items
  - Each call sets `Limit` to the number of items that the page still needs
  - DynamoDB applies `Limit` to the items that it reads, before `FilterExpression`
  - `hasNextPage` is `Boolean(LastEvaluatedKey)` of the last call
- 3 callers pass a page size:
  - `findManyByUserIdPaginated` (`pageSize: first`)
  - `findManyByDescription` (`pageSize: limit`, filter `contains(description, ...)`)
  - `detectPatterns` (`pageSize: sampleSize`)
- `findManyByUserIdPaginated` builds each cursor from its item (`createdAtSortable`, `date`, `id`), not from `LastEvaluatedKey`
- With a date filter, `buildQueryParams` uses `UserDateIndex`, and the tools always pass a date range
- The MCP server catches a thrown error and returns `Failed to run get_transactions`
- The LangChain tool error middleware returns `Tool 'get_transactions' failed unexpectedly.` for an error that is not a bad input error
- The LangChain tool is used by the assistant agent and by the create-transaction agent
- In the MCP server, only `get_transactions` uses `transactionRepository`
- Both LangChain agents still need `transactionRepository` for `get_categories` and the create-transaction subagent

## Goals / Non-Goals

**Goals:**

- The tools read transactions only through the transaction service
- One tool response holds at most 100 transactions
- A page with a selective filter needs few database calls

**Non-Goals:**

- Tell the agent in the system prompts when to read more pages
- A page size that the agent can choose
- A cursor that holds the filters

## Decisions

### 1. The tools call `findManyPaginated` with a fixed page size

Both tools call `transactionService.findManyPaginated` with `pagination: { first: MAX_PAGE_SIZE, after }` and the filters of the input.
The tools import `MAX_PAGE_SIZE` from `types/pagination.ts`.
A service failure, for example start > end, becomes the failure of the tool.
A thrown error, for example from `decodeCursor`, goes to the existing error handling of the MCP server and of the LangChain middleware.

Alternatives:

- A new service method for agents
  - It repeats `findManyPaginated` without a new rule
- A `first` input for the agent
  - The agent can then ask for pages that are too large for its context

### 2. A shared agent DTO maps the connection

`agent-dtos/transaction-connection-dto.ts` has `TransactionConnectionDto` and `toTransactionConnectionDto`:

```ts
{
  transactions: edges.map((edge) => toTransactionDto(edge.node)),
  pageInfo: { hasNextPage, endCursor },
}
```

Both tools call `toTransactionConnectionDto(connectionResult.success)`.
The argument type is `Connection<Transaction>` from `types/pagination.ts`, not a port type, so agent DTOs stay free of ports.
`endCursor` is `undefined` on an empty page, so JSON leaves it out.

Alternative:

- Inline mapping in each tool
  - The same mapping is in 2 places

### 3. `after` is a non-empty string

The input schema of both tools has `after: z.string().min(1).optional()`.
An empty string is an input validation error, so the agent can correct it.
Without `min(1)`, the repository reads `""` as no cursor and returns the first page again.

### 4. The 365-day limit leaves the tools

The tools stop calling `validateDateRange`, and the tool descriptions stop naming `MAX_DATE_RANGE_DAYS`.
`services/date-range-policy.ts` stays, because `aggregate-transactions-service` uses it.

### 5. The tool description explains the pages

Both descriptions say:

- The tool returns at most 100 transactions per call, newest date first
- If `pageInfo.hasNextPage` is true, call again with the same filters and `after: pageInfo.endCursor`
- Pass `endCursor` back exactly as given
- A next page can be empty

The system prompts do not change.
The agent decides when it needs more pages, because not every question needs all pages.

### 6. `paginateQuery` doubles `Limit`

`paginateQuery` gets one more recursion argument: `readLimit`, the `Limit` of this call.
It is `pageSize` by default, and each recursive call passes `readLimit * 2`.

```
call 1:  Limit = pageSize                (the same as today)
call n:  Limit = 2 x Limit of call n-1
stop:    accumulated >= pageSize, or no LastEvaluatedKey
return:  first pageSize items
         hasNextPage = items were cut off || LastEvaluatedKey is set
```

- DynamoDB still stops each call at 1 MB, so a large `Limit` needs no cap
- A broad filter fills the page in the first call, so the read size does not grow
- A selective filter grows the read size fast, so the number of calls stays small
- The last call reads at most about twice the items that the page needs
- A call without `pageSize` does not change

Cutting is safe for `findManyByUserIdPaginated`, because each cursor comes from its item.
`ExclusiveStartKey` can be any item key, not only `LastEvaluatedKey`.
`findManyByDescription` and `detectPatterns` do not use cursors, and they get the same items as today, with fewer calls.

Alternatives:

- No `Limit` when a filter is set
  - `isArchived = false` is in every filter, so each page reads 1 MB, about 100 times the cost of a small page
- A larger page size, for example 1000
  - It also grows the response, and the response must stay small for the LLM context
- A `Limit` from the match rate of the previous calls
  - It needs more code, and doubling gives a similar number of calls

### 7. The old scenarios leave the main specs in a task

OpenSpec rejects a MODIFIED requirement that drops a scenario of the main spec.
It also rejects a requirement that is in both REMOVED and ADDED.
The spec deltas use MODIFIED without the old scenarios.
The first task deletes these scenarios from the main specs:

- `openspec/specs/mcp-server/spec.md`: "Date range exceeding the limit is rejected" under "List Transactions via MCP"
  - The scenario with the same name under `aggregate_transactions` stays
- `openspec/specs/assistant/spec.md`: "Transaction queries are capped at 365 days"

After this task, `openspec validate` passes, and archive applies the MODIFIED blocks.

Alternative:

- REMOVED and ADDED with new requirement names
  - The new names exist only to drop one scenario

### 8. The MCP server drops `transactionRepository`

`McpServerDependencies` and `resolveMcpServerFactory` in `dependencies/index.ts` stop passing `transactionRepository`.
The LangChain agents keep it for `get_categories` and the subagent, and their `get_transactions` call sites pass `transactionService`.

## Risks / Trade-offs

- [An agent stops after the first page when it needs more, for example in the widening history search of the create-transaction agent] → The tool description explains the pages. Run `assistant-agent.eval.test.ts` and `create-transaction-agent.eval.test.ts`. The system prompts get no paging rule
- [An agent reads all pages of a dense range and fills its context] → Accepted. The agent decides, and `aggregate_transactions` exists for totals
- [A cursor reused with other account, category, or type filters starts in the middle of the new results] → The tool description says to keep the same filters
- [A cursor reused with a date range that does not hold it makes DynamoDB reject the start key] → The tool returns the generic failure, the same as a cursor that cannot be decoded
- [`hasNextPage` is true and the next page is empty] → The tool description says that a next page can be empty
- [The doubled read changes 3 repository methods] → Repository tests with a real database cover the cut, `hasNextPage` after a cut, a selective filter that needs more than one call, and items with the same date at the cut
- [The last call of a selective page reads up to about twice the needed items] → Accepted. It is much less than the calls that it saves
- [External MCP clients get a new output shape] → MCP clients read the tool description on each connection, and the change has no other consumers
- [`openspec validate` fails until the first task runs] → No hook or CI job runs it, and the first task fixes it

## Migration Plan

- No data migration
- Deploy the backend as usual
- Rollback: deploy the previous version

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. Both tools call only the transaction service. The repository change stays in the outbound adapter
- **Backend Port Interfaces**: complies. The tools depend on the `TransactionService` port, and no port changes
- **Result Pattern**: complies. The tools return the Result of `findManyPaginated`
- **Input Validation**: complies. The input schemas check the structure, and the service checks the date order
- **Vendor Independence**: complies. The doubled read is inside the DynamoDB adapter. A read in batches with a limit is a common database operation
- **Backend Repositories**: complies. All database access stays in repositories
- **Test Strategy**: complies. Tool tests use service mocks, and repository tests use a real database
- No violations
