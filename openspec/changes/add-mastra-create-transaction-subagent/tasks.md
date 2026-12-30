# Tasks

All paths are relative to `backend/src/`.
Run all commands in `backend/`.
Follow the `testing` skill for each test.

## 1. Shared Texts

- [x] 1.1 Rename `mastra/agents/create-transaction-prompt.ts` and its test file to `create-transaction-texts.ts` and `create-transaction-texts.test.ts`, and change the imports in the LangChain and Mastra agents and their tests; verify `npm test -- src/langchain/agents src/mastra/agents` passes without a change to the expectations, and `grep -rn "create-transaction-prompt" src` finds nothing
- [x] 1.2 Move the description from `langchain/agents/create-transaction-subagent.ts` to the exported constant `CREATE_TRANSACTION_AGENT_DESCRIPTION` in `create-transaction-texts.ts`, and import it in the LangChain subagent tool; verify `git diff` shows the same text in the new place, and `npm test -- src/langchain/agents` passes

## 2. Subagent

- [x] 2.1 In `mastra/agents/assistant-agent.test.ts`, create the assistant agent with a create-transaction agent that has its own fake model; verify `npm test -- src/mastra/agents/assistant-agent.test.ts` passes for the 6 cases that the file had before this change
- [x] 2.2 In `mastra/agents/assistant-agent.test.ts`, add a case: the assistant agent has the tool `agent-create_transaction` with the shared description; verify it fails before task 2.6, because the assistant agent has no subagent
- [x] 2.3 In `mastra/agents/assistant-agent.test.ts`, add a case: the subagent gets only its own system prompt and the prompt from the assistant agent; verify it fails before task 2.6, because the assistant agent has no subagent
- [x] 2.4 In `mastra/agents/assistant-agent.test.ts`, add a case: the subagent uses its own step limit, not the lower `maxSteps` value from the assistant agent; verify it fails before task 2.6, because the assistant agent has no subagent
- [x] 2.5 In `mastra/agents/create-transaction-agent.ts`, set `description` to the shared constant; verify `npm test -- src/mastra/agents/create-transaction-agent.test.ts` passes
- [x] 2.6 In `mastra/agents/assistant-agent.ts`, add the required parameter `createTransactionAgent`, the subagent `create_transaction`, and the delegation options `messageFilter` and `onDelegationStart`, as decisions 2, 4, and 5 describe; verify all tests from tasks 2.1 to 2.4 pass

## 3. Mastra Studio

- [x] 3.1 In `dependencies/mastra.ts`, pass the existing create-transaction agent to the assistant agent; verify `npm run typecheck`, `npm run lint`, and `npm run depcruise` pass
- [x] 3.2 In Mastra Studio, with Playwright and a real model, send "coffee 5 EUR" to the assistant agent in a new thread; verify the local database has exactly one new transaction, an expense of 5 EUR
- [x] 3.3 In Mastra Studio, with Playwright and a real model, send "bought bread 2 EUR and milk 1 EUR as two transactions" to the assistant agent in a new thread; verify the local database has exactly two new transactions, an expense of 2 EUR and an expense of 1 EUR
- [x] 3.4 In Mastra Studio, with Playwright and a real model, send "How much did I spend this month?" to the assistant agent in a new thread; verify the trace has no call of `agent-create_transaction`
- [x] 3.5 Open the trace of task 3.2 in the `Traces` tab; verify it has at least one run of the create-transaction agent, and each one is inside the run of the assistant agent
- [x] 3.6 Open the trace of task 3.3 in the `Traces` tab; verify it has at least one run of the create-transaction agent, and each one is inside the run of the assistant agent
- [x] 3.7 Report the answer of the model in task 3.2; verify the report has the full text of the answer
- [x] 3.8 Report the answer of the model in task 3.3; verify the report has the full text of the answer
- [x] 3.9 Report the answer of the model in task 3.4; verify the report has the full text of the answer
- [x] 3.10 Report the use of `instructions` in the trace of task 3.2; verify the report has the value for each call of `agent-create_transaction` (an empty value is also a valid result)
- [x] 3.11 Report the use of `instructions` in the trace of task 3.3; verify the report has the value for each call of `agent-create_transaction` (an empty value is also a valid result)

## 4. Integration Check

- [x] 4.1 Run `npm test`; verify all tests pass
- [x] 4.2 Run `npm run typecheck`; verify it reports no errors
- [x] 4.3 Run `npm run format`; verify it reports no remaining lint issues
- [x] 4.4 Run `npm run depcruise`; verify it reports no dependency violations
- [x] 4.5 Run `npm run build`; verify it completes without errors
- [x] 4.6 Run `grep "^// src/mastra/agents/" dist/*.mjs` after the build; verify it finds only `assistant-prompt.ts` and `create-transaction-texts.ts`

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. Both agents are outbound adapters, and task 3.1 connects them in the composition root
- **Authentication & Authorization**: complies. The tools of the subagent read the user ID only from the request context
- **Backend Repositories, Database Record Hydration, Soft-Deletion**: covered by the existing exception for Mastra memory
- **Vendor Independence**: complies. The change adds no cloud service
- **Test Strategy**: complies. Each test is next to its source file, and the new tests come before the code
- **Code Quality Validation**: complies. Group 4 runs the full validation pipeline

No violations.
