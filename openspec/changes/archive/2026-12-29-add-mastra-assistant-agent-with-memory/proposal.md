# Proposal

## Why

The assistant agent is the next agent to move from LangChain to Mastra, and its tools are already Mastra tools.
It answers follow-up questions, so it needs the chat history.
This change proves that a Mastra agent can keep its chat history in DynamoDB, before the app depends on it.

## What Changes

- Add the assistant agent to Mastra with its 11 tools and the current system prompt, and run it only in Mastra Studio
- Keep its chat history in DynamoDB, with Mastra memory and the published DynamoDB adapter of Mastra
- Load the last 20 messages into each run, as today
- Keep tool calls and tool results in the history, which is the Mastra default
- Let messages expire after 24 hours, as today, and threads after 30 days, both through DynamoDB TTL
- Add the memory table to the development, test, and production environments
- Give the web Lambda and the background job Lambda access to the table
- Keep the traces in the local LibSQL file, because the DynamoDB adapter does not support traces
- Add an exception for Mastra memory to the repository rules in the constitution

The app continues to use the LangChain agent, so users see no change.

**Known limitation:** the Mastra agent cannot create transactions until step 6 of the migration plan.
A message such as "coffee 5 EUR" does not work in Mastra Studio until then.

## Migration Plan

This section gives the context of this change.
It replaces the plan in `migrate-assistant-tools-to-mastra`.

**Done:**

1. **Mastra setup** (`set-up-mastra`, #870): add Mastra and Mastra Studio, and use `get_accounts` in Mastra Studio and in the LangChain agents
2. **Create-transaction tools** (`migrate-create-transaction-tools-to-mastra`, #871): move the other five tools of the create-transaction agent
3. **Create-transaction agent** (`add-mastra-create-transaction-agent`, #872): add the agent to Mastra, and run it only in Mastra Studio with local traces
4. **Assistant tools** (`migrate-assistant-tools-to-mastra`, #874): move the six tools that only the assistant agent uses

**This change:**

5. **Assistant agent with memory**: add the assistant agent without its subagent, and prove that it keeps its memory in DynamoDB

**Future:**

Each step gets its own proposal, and the order can change.

6. **Create-transaction subagent**: connect the create-transaction agent to the assistant agent with the native subagents of Mastra
   - By default, a native subagent gets the full chat and the system prompt of the assistant agent, so this step must limit what it gets
7. **Experiments**: move the eval cases to Mastra datasets, and compare the LangChain agents with the Mastra agents
8. **Use in the app**: implement the agent port with Mastra, replace the `ChatMessages` history with Mastra memory, add LangSmith tracing, and connect the services to the Mastra agents
   - The thread ID must be `<user ID>:<session ID>` with the ID of the signed-in user; the app uses it only internally, and the client sees only the session ID
   - In production, the Lambdas must read `CHAT_THREAD_TTL_SECONDS` from the SSM Parameter Store, like the other chat settings in `bootstrap.ts`
   - A run fails when an answer with its tool results is larger than 400 KB, the item limit of DynamoDB, so this step must handle that case
   - Mastra returns a blocked second call of `create_transaction` as a failure, so the service must not report a failure when the first call saved the transaction
9. **Removal of LangChain**: delete the LangChain agents, tools, and dependencies, the Phoenix evals, and the `ChatMessages` table with its repository
10. **MCP server**: use the same tool definitions for the agents and the MCP server, with a wrapper for guide tokens

The app uses the LangChain agents until step 8.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
The behavior of the app does not change, so the change sets `skip_specs: true`.

## Impact

- **Dependencies**: new `@mastra/memory` and `@mastra/dynamodb` in `backend`
- **Backend**: `src/mastra/agents`, `src/dependencies`, and `src/db/table-definitions.ts`; the LangChain agent only imports the shared prompt
- **Infrastructure**: new table, Lambda permissions, and environment variable in `infra-cdk`
- **Local setup**: developers add `MASTRA_MEMORY_TABLE_NAME` to `.env` and `.env.test`, and create the table; the new variable `CHAT_THREAD_TTL_SECONDS` is optional
- **Production data**: the new table stays empty until step 8
- **Documentation**: `docs/constitution.md`
- **GraphQL API, MCP API, frontend**: no change

## Constitution Compliance

Exceptions, only for Mastra memory:

- **Backend Repositories, Database Record Hydration**: the Mastra adapter reads and writes the table without a project repository and its validation
- **Authentication & Authorization**: the adapter does not filter each query by user ID; in the app, each thread ID starts with the ID of the signed-in user instead
- **Soft-Deletion**: messages and threads expire instead

Principles that the change follows:

- **Vendor Independence**: a different Mastra storage adapter can replace DynamoDB
- **Backend Hexagonal Architecture**: the agent is an outbound adapter, and the composition root creates it with its memory
- **Test Strategy**: tests are next to the source files
- **Code Quality Validation**: the full validation pipeline runs before completion

No other violations.
