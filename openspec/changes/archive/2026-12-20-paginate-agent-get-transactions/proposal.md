# Proposal

## Why

The MCP and LangChain `get_transactions` tools call `transactionRepository.findManyByUserId` directly.
This causes 3 problems.
The paginated read that replaces it has a 4th problem.

**1. The tools break the hexagonal architecture.**
Inbound adapters must call services, not repositories.

**2. One response has no size limit.**
`findManyByUserId` returns all rows in the date range in one response.
The only bound is the 365-day limit (`validateDateRange`).
A dense range can return a response too large for one tool result.
With pages, the agent gets a bounded response and decides if it needs more.

**3. The 365-day limit blocks valid queries.**
For example, 10 years of a category with about 10 transactions per year is a small result, but the tools reject it.

**4. A paginated read with a selective filter makes many small reads.**
`paginateQuery` sets `Limit` to the number of rows that the page still needs.
DynamoDB applies `Limit` to the rows that it reads, before it applies the filters.
With a selective filter, each call reads at most about 100 rows and finds few matches.
For example, 10 years of 3,000 transactions per year with 100 matches takes about 300 sequential calls for one page.
Without the 365-day limit, the tools make such long-range queries possible.

## What Changes

- Both tools call `transactionService.findManyPaginated` with a fixed `first: MAX_PAGE_SIZE` (100)
- Both tools drop the `transactionRepository` dependency
- The MCP server drops `transactionRepository` from its dependencies, because no other MCP tool uses it
- **BREAKING**: both tools return `{ transactions, pageInfo: { hasNextPage, endCursor } }`, not an array
  - The output does not include `hasPreviousPage` or `startCursor`
  - `endCursor` is absent when the page has no transactions
- New optional input `after`: the `endCursor` of the previous page
  - An empty string is an input error
  - A cursor that cannot be decoded is an internal error
- Remove the 365-day limit and the `validateDateRange` call from both tools
- `startDate` and `endDate` stay required
- The start > end check stays, through the existing check in `findManyPaginated`
- The tools never request a count
- The tool description tells the agent:
  - If `pageInfo.hasNextPage` is true, call again with the same filters and `after: pageInfo.endCursor`
  - Pass `endCursor` back exactly as given
  - A next page can be empty
- `paginateQuery` doubles `Limit` on each call while the page is not full
  - The first call uses the number of rows that the page needs, as today
  - DynamoDB still stops each call at 1 MB
  - The result is cut to the page size
  - `hasNextPage` is true when rows were cut off or `LastEvaluatedKey` remains
  - All callers that pass a page size get the change: `findManyByUserIdPaginated`, `findManyByDescription`, and `detectPatterns`

Out of scope:

- Aggregation reads and the 365-day limit of `aggregate_transactions`
- The `get_categories` keywords that are built from `transactionRepository`
- The service port imports types from the repository port
- Other inbound adapters that call repositories directly

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `mcp-server`: "List Transactions via MCP" gets the new output shape, the `after` input, pagination scenarios, and loses the 365-day rule
- `assistant`: "AI-Powered Financial Analysis" loses the scenario "Transaction queries are capped at 365 days"

## Impact

- **Backend MCP**: `mcp/tools/get-transactions.ts`, `mcp/server.ts`, and their tests
- **Backend LangChain**: `langchain/tools/get-transactions.ts`, its test, and the tool call sites in `assistant-agent.ts` and `create-transaction-agent.ts`
- **Backend agent DTOs**: new `agent-dtos/transaction-connection-dto.ts`, which both tools use
- **Backend wiring**: `dependencies/index.ts` stops passing `transactionRepository` to the MCP server
- **Agents**: the assistant agent and the create-transaction agent both use the LangChain tool and get the new output
- **MCP clients**: external agents get the new output shape and read the new tool description
- **Backend repositories**: `repositories/dyn-base-repository.ts` and the repository tests
- **GraphQL API**: the Transactions page makes fewer reads with a selective filter, and the schema does not change
- **Database cost**:
  - A page returns at most 100 rows
  - With a broad filter, the first call fills the page, the same as today
  - With a selective filter, the example in Why takes about 9 calls, not about 300
  - The last call can read up to about twice the rows that the page needs
- **Services, frontend**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. Both tools call only the transaction service, which fixes the current violation
- **Backend Port Interfaces**: complies. The tools depend on the `TransactionService` port
- **Result Pattern**: complies. The tools return the Result of `findManyPaginated`
- **Input Validation**: complies. The input schema checks the input structure, and the service checks the date order
- **Vendor Independence**: complies. The read change stays inside the DynamoDB repository adapter, and the repository ports do not change
- **Test Strategy**: complies. The tool tests cover the new input and output, and repository tests with a real database cover the doubled reads
- No violations
