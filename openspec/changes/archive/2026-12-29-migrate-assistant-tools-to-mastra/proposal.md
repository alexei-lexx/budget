# Proposal

## Why

The project moves its AI agents from LangChain to Mastra in small steps.
The create-transaction agent and its tools already exist in Mastra.

The assistant agent is next, but six of its tools exist only in LangChain.
This change moves these tools, so that a later change can move the agent itself.

## What Changes

- Write six agent tools as Mastra tools: `avg`, `calculate`, `create_account`, `update_account`, `create_category`, and `update_category`
- Make the LangChain version of each tool from its Mastra tool, so the assistant agent uses it without a behavior change
- Remove the `withModelOutput` wrapper, because each tool then converts the `Result` itself
- Return a failure from `calculate` when the result is not a finite number, such as `1/0`; today the model gets a success with the value `null`
- Calculate `avg` without floating-point errors, as `sum` does; today the average of `0.1` and `0.2` is `0.15000000000000002`
- Carry over each existing test case of the six tools to the tests of the Mastra tools, except for the default `excludeFromReports`, and keep the LangChain tests

Except for these `calculate` and `avg` cases, the assistant agent receives the same tool names, descriptions, input schemas, and outputs as before.

Mastra Studio does not show the six tools yet.
It shows only tools that belong to a Mastra agent, and the assistant agent moves in the next change.

Out of scope:

- The create-transaction subagent tool, which moves together with the assistant agent
- The future steps in the next section

## Migration Plan

This section gives the context of this change.

**Done:**

1. **Mastra setup** (`set-up-mastra`, #870): add Mastra and Mastra Studio, and use `get_accounts` in Mastra Studio and in the LangChain agents
2. **Create-transaction tools** (`migrate-create-transaction-tools-to-mastra`, #871): move the other five tools of the create-transaction agent
3. **Create-transaction agent** (`add-mastra-create-transaction-agent`, #872): add the agent to Mastra, and run it only in Mastra Studio with local traces

**This change:**

4. **Assistant tools**: move the six tools that only the assistant agent uses

**Future:**

Each step gets its own proposal, and the order can change.

5. **Assistant agent**: add the assistant agent and its create-transaction subagent to Mastra, and run them only in Mastra Studio
6. **Experiments**: move the eval cases to Mastra datasets, and compare the LangChain agents with the Mastra agents
7. **Use in the app**: implement the agent port with Mastra, add LangSmith tracing, and connect the services to the Mastra agents
   - Mastra returns a blocked second call of `create_transaction` as a failure, so the service must not report a failure when the first call saved the transaction
8. **Removal of LangChain**: delete the LangChain agents, tools, and dependencies, and the Phoenix evals
9. **MCP server**: use the same tool definitions for the agents and the MCP server, with a wrapper for guide tokens

The app uses the LangChain agents until step 7.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
The `ai-agent-trace` spec already requires that the agent receives the reason of an invalid calculation, so the `calculate` fix changes no requirement.
No spec describes the precision of `avg`.
The change sets `skip_specs: true`.

## Impact

- **Backend agent tools**: six new Mastra tools; the LangChain tools keep their files and function names
- **Backend agents**: both LangChain agents stop using `withModelOutput`
- **Backend tests**: the tests of the LangChain tools expect plain objects instead of a `Result`; the tests of the message extractors stop using `withModelOutput`
- **Agent evals**: the assistant evals run before the merge; a failed case blocks the merge only if this change causes it, because the answers of the model vary between runs
- **Mastra Studio, dependencies, configuration, and data**: no change
- **GraphQL API, MCP API, frontend, infrastructure**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The Mastra tools are inbound adapters that call only services
- **Result Pattern**: complies. The services still return a `Result`, and each tool converts it at the boundary. `avg` and `calculate` call no service
- **Authentication & Authorization**: complies. The user ID comes only from the request context, and the model cannot see or set it
- **Vendor Independence**: complies. The change adds no cloud service
- **Test Strategy**: complies. Each test file is next to its source file
- **Code Quality Validation**: complies. The full validation pipeline runs before completion
- No violations
