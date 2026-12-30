# Design

## Context

See `proposal.md` for the motivation and the scope.

Checks with `@mastra/core` 1.91.0 and a fake model showed:

- A native subagent is a tool with the name `agent-<key>`, and the description of the agent is the description of the tool
- Mastra calls the subagent with the same method as the assistant agent, `generate` or `stream`, and this design works with both
- By default, the subagent gets the chat and the system prompt of the assistant agent
- The assistant agent can send a `maxSteps` value; with 3, a subagent that needs 11 model calls stops after 3 and returns no text
- The subagent gets the request context, so the user ID, the date, and the voice input flag need no extra code

## Goals / Non-Goals

**Goals:**

- Give the subagent the same input as in the LangChain version
- Change a default of Mastra only when it can prevent a correct transaction

**Non-Goals:**

- Steps of the subagent in the agent trace of the app
- A limit for the size of saved tool results
- Changes in the system prompts of the two agents

## Decisions

### 1. Structure

```text
backend/src/
  dependencies/
    mastra.ts                         passes the create-transaction agent to the assistant agent
  langchain/agents/
    create-transaction-agent.ts       changes the import path
    create-transaction-subagent.ts    imports the description
  mastra/agents/
    assistant-agent.ts                adds the subagent and the delegation options
    create-transaction-agent.ts       adds the description
    create-transaction-texts.ts       new name of create-transaction-prompt.ts, adds the description
```

### 2. The assistant agent uses a native subagent

`createAssistantAgent` gets the create-transaction agent as a new required parameter, `createTransactionAgent`.
It adds the agent with `agents: { create_transaction: createTransactionAgent }`, so the tool name is `agent-create_transaction`.
`mastra.ts` passes the instance that it already registers in Mastra Studio.

Alternatives:

- **A tool that calls the create-transaction agent, as in LangChain**: rejected, because it needs its own code for tracing and cancellation; its advantages are one input field, no extra thread, and smaller saved messages
- **The assistant agent creates its own subagent**: possible, as in LangChain, but rejected, because it makes a second copy of an agent that `mastra.ts` already creates, without a benefit

### 3. LangChain and Mastra import one description

The description moves from the LangChain subagent tool to a constant in `create-transaction-texts.ts`, without a change in the text.

This file is the current `create-transaction-prompt.ts`, which both versions already use for the system prompt.
It gets a new name, because the description is not a prompt.
It has no Mastra imports, so the Lambda bundles get no Mastra agent code.

Alternatives:

- **A copy in each version**: rejected, because the two texts can become different before the comparison in step 7 of the migration plan
- **A separate file for the description**: rejected, because it is a file for only one constant

### 4. The subagent gets only the prompt

`messageFilter` returns an empty list, so the subagent gets its own system prompt and the prompt from the assistant agent.
The assistant agent must put all details from the chat into the prompt, as in the LangChain version.

Alternative:

- **Send the chat too**: rejected, because an old message such as "lunch 12 EUR" can then cause a wrong or a second transaction

### 5. The step limit comes from the subagent

`onDelegationStart` returns the `maxSteps` value from the default options of the subagent as `modifiedMaxSteps`.
It replaces the value that the assistant agent sends:

```ts
onDelegationStart: async () => {
  const { maxSteps } = await createTransactionAgent.getDefaultOptions();

  return { modifiedMaxSteps: maxSteps };
},
```

Alternatives:

- **A fixed number in the hook**: rejected, because it can become different from the limit of the subagent
- **No hook**: rejected, because a low value stops the subagent before it creates the transaction

### 6. All other defaults of Mastra stay

- **Instructions**: the assistant agent can add instructions to the system prompt of the subagent, because it can use them on purpose
- **Reply**: the assistant agent gets the reply of the subagent without changes
- **Memory**: the subagent uses the memory of the assistant agent, in a new thread for each call
- **Errors**: the existing error hook gives the assistant agent a generic message, and the log gets the details

### 7. Tests

The tests check the code of this project, not the behavior of Mastra.

**Unit tests** of the Mastra assistant agent, with one fake model for each agent and a memory mock:

- The assistant agent has the tool `agent-create_transaction` with the shared description
- The subagent gets only its own system prompt and the prompt from the assistant agent
- The subagent finishes when it needs more steps than the `maxSteps` value from the assistant agent

The existing tests keep their expectations; only their imports and the setup of the assistant agent change.

**Check in Mastra Studio**, done by the coding agent with Playwright and a real model:

1. Send "coffee 5 EUR", and check that the local database has one new transaction with the correct amount
2. Send "bought bread 2 EUR and milk 1 EUR as two transactions", and check that the database has two new transactions
3. Ask about the spending of this month, and check that the assistant agent does not call the subagent
4. Check in the `Traces` tab that the run of the subagent is inside the run of the assistant agent
5. Report each use of `instructions` in the traces

The traces prove the results of these checks.

## Risks / Trade-offs

- [The assistant agent adds instructions that conflict with the rules of the subagent] → Accepted; the traces show the instructions, and step 7 measures the effect
- [The assistant agent changes the words of the user in the prompt] → The description forbids it, as in the LangChain version; the traces show the prompt
- [The user asks for two transactions, but the assistant agent calls the subagent only once, so only one transaction is created] → The assistant agent must call the subagent once for each transaction; no prompt tells it to do this yet
- [The saved message of the assistant agent contains the tool results of the subagent, so it reaches the limit of 400 KB sooner] → Accepted for Mastra Studio; step 8 must handle this limit
- [The reply of the subagent is empty, so the assistant agent does not know if the transaction exists] → Accepted for Mastra Studio; the system prompt of the subagent requires a reply for success and for errors

## Migration Plan

- Deploy in the usual way; the change needs no data migration and no new configuration
- To roll back, revert the change and deploy again

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies, because both agents are outbound adapters, and the composition root connects them
- **Authentication & Authorization**: complies, because the tools of the subagent read the user ID only from the request context
- **Backend Repositories, Database Record Hydration, Soft-Deletion**: covered by the existing exception for Mastra memory, because the subagent uses the same memory
- **Vendor Independence**: complies, because the change adds no cloud service
- **Test Strategy**: complies, because each test is next to its source file
- **Code Quality Validation**: complies, because the full validation pipeline runs before completion

No violations.
