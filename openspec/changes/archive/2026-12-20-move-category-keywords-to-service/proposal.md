# Proposal

## Why

The LangChain tool `get_categories` reads transactions directly from `TransactionRepository` to build category keywords.
The constitution says that LangChain agent tools call only services.
The tool also holds business logic: the lookback window, the keyword limit, and the filter and deduplication rules.

## What Changes

- Service port: add `CategoryWithKeywords = { category: Category; keywords: string[] }`
- Service port: add `CategoryService.findManyWithKeywords({ userId, scope, today, lookbackDays?, maxKeywordsPerCategory? })`
  - It returns `Result<CategoryWithKeywords[], string>`
  - `lookbackDays` defaults to 90 and `maxKeywordsPerCategory` defaults to 10
  - Only tests pass `lookbackDays` and `maxKeywordsPerCategory`
- Service: move the keyword logic from the tool to `CategoryServiceImpl`
  - `CategoryServiceImpl` already gets `TransactionRepository` through its constructor
- LangChain tool `get_categories`: call `findManyWithKeywords` and map the result to the agent DTO with keywords
- LangChain: remove the `transactionRepository` dependency from the `get_categories` tool, the `create_transaction` subagent tool, the assistant agent, and the create-transaction agent
- Dependencies: stop passing `transactionRepository` to the agents
- Tests: move the keyword tests from the tool tests to the category service tests

Out of scope:

- GraphQL context and dataloaders that use repositories directly
- Keywords in the MCP tool `get_categories`

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
The agent output does not change, so no spec changes.
The change sets `skip_specs: true`.

## Impact

- **Backend ports**: `ports/services/category-service.ts`
- **Backend services**: `services/category-service.ts` and its test
- **Backend LangChain tools**: `langchain/tools/get-categories.ts`, `langchain/tools/create-transaction-subagent.ts`, and their tests
- **Backend LangChain agents**: `langchain/agents/assistant-agent.ts`, `langchain/agents/create-transaction-agent.ts`, their tests, and their eval tests
- **Backend dependencies**: `dependencies/index.ts`
- **Backend test utils**: `test-utils/services/category-service-mocks.ts`
- **Agent behavior**: no change
- **Frontend**: no change
- **Production data**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. This change fixes a violation: the LangChain tool now calls only services
- **Backend Services**: complies. The keyword logic moves into the category service
- **Backend Port Interfaces**: complies. The new method and type are added to the service port first
- **Result Pattern**: complies. `findManyWithKeywords` returns a Result
- **Backend Repositories**: complies. The service uses the existing `findManyByUserId` repository method
- **Test Strategy**: complies. Service tests cover the keyword logic
- No violations
