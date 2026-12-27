# Proposal

## Why

The project moves its AI agents from LangChain to Mastra in small steps.
The first step, `set-up-mastra`, showed with `get_accounts` that a Mastra tool works in the current LangChain agents and in Mastra Studio.

This change is the next step.
It moves the other tools of the create-transaction agent, so that a later change can move the agent itself.

## What Changes

- Write five agent tools as Mastra tools: `get_categories`, `get_transactions`, `aggregate_transactions`, `create_transaction`, and `sum`
- Make the LangChain version of each tool from its Mastra tool, so the assistant agent and the create-transaction agent use it without changes
- Make `sum` return its success output directly, without a `Result`, because it has no failure case
- Add the five tools to Mastra Studio
- Carry over each existing test case of the five tools to the tests of the Mastra tools, and keep the LangChain tests
- Add the `get_accounts` cases that the tests of the Mastra tool do not have: tool name, empty list, invalid scope, and active and archived accounts together
- Add the cases that `create_transaction` does not have at tool level: service failure and invalid input
- Describe in the backend README that `get_categories` also needs the current date in the request context

The agents receive the same tool names, descriptions, input schemas, and outputs as before.

Out of scope:

- The `avg` and `calculate` tools, which only the assistant agent uses
- The tools that create and update accounts and categories
- The tools of the MCP server
- Agents, models, prompts, and evals in Mastra
- Removal of LangChain

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
The behavior of the agents does not change, and Mastra Studio is a developer tool, so the change sets `skip_specs: true`.

## Impact

- **Backend agent tools**: five new Mastra tools; the LangChain tools keep their files and function names
- **Backend agents**: no code change
- **Agent DTOs**: `src/agent-dtos/` gets schemas for the category, transaction, and transaction page DTOs; the fields do not change, so the MCP tools that use these DTOs do not change
- **Backend wiring**: `src/dependencies/mastra.ts`
- **Mastra Studio**: it can now run `create_transaction`, which writes to the local database
- **Agent evals**: they run before the merge; a failed case blocks the merge only if this change causes it, because the answers of the model vary between runs
- **Documentation**: `backend/README.md`
- **Dependencies, configuration, and data**: no change
- **GraphQL API, MCP API, frontend, infrastructure**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The Mastra tools are inbound adapters that call only services, and the composition root connects them
- **Result Pattern**: complies. The services still return a `Result`, and each tool converts it at the boundary. `sum` calls no service
- **Authentication & Authorization**: complies. In production, the user ID comes only from the authenticated user, and the model cannot see or set it
- **Vendor Independence**: complies. The change adds no cloud service
- **Test Strategy**: complies. Each test file is next to its source file
- **Code Quality Validation**: complies. The full validation pipeline runs before completion
- No violations
