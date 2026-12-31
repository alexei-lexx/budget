# Proposal

## Why

The Mastra assistant agent cannot create transactions, so a message such as "coffee 5 EUR" does not work in Mastra Studio.
The Mastra create-transaction agent already exists, but the assistant agent cannot call it.
The assistant agent needs this subagent before it can be compared with the LangChain agent and used in the app.

## What Changes

- Connect the create-transaction agent to the assistant agent with the native subagents of Mastra
- Use the description of the LangChain subagent also for the Mastra subagent, so that both assistant agents know when to call it
- Send the subagent only the prompt that the assistant agent writes, without the chat and the system prompt of the assistant agent
- Always give the subagent its own configured step limit, so that the assistant agent cannot stop it before it creates the transaction
- Give the reply of the subagent to the assistant agent without changes

The app continues to use the LangChain agents, so users see no change.

**Accepted limitations:**

- The assistant agent can add instructions to the system prompt of the subagent, which the LangChain version does not allow
- Each call of the subagent saves an extra thread in the agent memory, and this thread expires like the other threads
- The saved message of the assistant agent also contains the tool results of the subagent
- The reply of the subagent has no fallback text when it is empty, which the LangChain version has

## Migration Plan

This section gives the context of this change.
It replaces the plan in `add-mastra-assistant-agent-with-memory`.

**Done:**

1. **Mastra setup** (`set-up-mastra`, #870): add Mastra and Mastra Studio, and use `get_accounts` in Mastra Studio and in the LangChain agents
2. **Create-transaction tools** (`migrate-create-transaction-tools-to-mastra`, #871): move the other five tools of the create-transaction agent
3. **Create-transaction agent** (`add-mastra-create-transaction-agent`, #872): add the agent to Mastra, and run it only in Mastra Studio with local traces
4. **Assistant tools** (`migrate-assistant-tools-to-mastra`, #874): move the six tools that only the assistant agent uses
5. **Assistant agent with memory** (`add-mastra-assistant-agent-with-memory`, #875): add the assistant agent without its subagent, and keep its memory in DynamoDB

**This change:**

6. **Create-transaction subagent**: connect the create-transaction agent to the assistant agent, and run both only in Mastra Studio

**Future:**

Each step gets its own proposal, and the order can change.

7. **Experiments**: move the eval cases to Mastra datasets, and compare the LangChain agents with the Mastra agents
   - The traces must show whether the assistant agent adds instructions to the subagent, and whether they cause wrong transactions
8. **Use in the app**: implement the agent port with Mastra, replace the `ChatMessages` history with Mastra memory, add LangSmith tracing, and connect the services to the Mastra agents
   - The thread ID must be `<user ID>:<session ID>` with the ID of the signed-in user; the app uses it only internally, and the client sees only the session ID
   - In production, the Lambdas must read `CHAT_THREAD_TTL_SECONDS` from the SSM Parameter Store, like the other chat settings in `bootstrap.ts`
   - A run fails when an answer with its tool results is larger than 400 KB, the item limit of DynamoDB, so this step must handle that case; the tool results of the subagent are part of this size
   - Mastra returns a blocked second call of `create_transaction` as a failure, so the service must not report a failure when the first call saved the transaction
   - The agent trace must contain the steps of the subagent, also when the subagent fails
   - The text of a Mastra result joins the text of all steps, so the answer must come from the last step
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

- **Mastra agents**: the assistant agent gets the subagent, and the create-transaction agent gets the description
- **Agent memory**: the existing table also gets the threads of the subagent; in production, it stays empty until step 8
- **Dependencies, infrastructure, configuration**: no change
- **LangChain agents**: they share the description with the Mastra agents, and their behavior does not change
- **GraphQL API, MCP API, frontend**: no change

## Constitution Compliance

Principles that the change follows:

- **Backend Hexagonal Architecture**: both agents are outbound adapters, and the composition root connects them
- **Authentication & Authorization**: the subagent gets the user ID from the request context, and the model cannot see or set it
- **Backend Repositories, Database Record Hydration, Soft-Deletion**: the threads of the subagent use the existing exception for Mastra memory; their IDs start with the ID of the parent thread
- **Vendor Independence**: the change adds no cloud service
- **Test Strategy**: tests are next to the source files
- **Code Quality Validation**: the full validation pipeline runs before completion

No violations.
