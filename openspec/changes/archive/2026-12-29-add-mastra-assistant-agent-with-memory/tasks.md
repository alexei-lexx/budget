# Tasks

All paths are relative to `backend/src/`, except where a path starts with `backend/`, `infra-cdk/`, or `docs/`.
Run all commands in `backend/`, except where a task names a different folder.
Follow the `testing` skill for each test.
Decision 9 of `design.md` lists the test cases.

## 1. Shared Parts

- [x] 1.1 Before the prompt moves, write the current prompt of the LangChain assistant agent for a fixed date to a file in `tmp/` of the project root; verify the file starts with `## Role` and ends with the current date section
- [x] 1.2 Add `mastra/agents/assistant-prompt.test.ts` with the case for the current date; verify it fails because the function does not exist
- [x] 1.3 Add `mastra/agents/assistant-prompt.ts` with `createSystemPrompt({ today })`, without Mastra imports, as decision 2 describes; verify the test from task 1.2 passes, and the text is identical to the file from task 1.1
- [x] 1.4 In `langchain/agents/assistant-agent.ts`, use `createSystemPrompt` and remove the old prompt; verify `npm test -- src/langchain/agents` passes without a change to the tests
- [x] 1.5 Move `agentRequestContextSchema`, `createToolErrorHook`, and `createAgentDefaultOptions` from `mastra/agents/create-transaction-agent.ts` to their own files, as decision 3 describes; verify `npm test -- src/mastra/agents` passes without a change to the tests

## 2. Memory Table

- [x] 2.1 Add `MASTRA_MEMORY_TABLE_NAME` to `backend/.env.example` and `backend/.env.test.example`, and to the local `.env` and `.env.test` files; add the table to `db/table-definitions.ts`, as decision 5 describes; verify `npm run db:create` and `npm run test:db:create` create the table with TTL and skip the existing tables, and `npm run test:db` passes
- [x] 2.2 In `infra-cdk/test/backend-cdk.test.ts`, change the number of tables to nine; verify `npm test` in `infra-cdk/` fails
- [x] 2.3 In `infra-cdk/lib/backend-cdk-stack.ts`, add `MastraMemoryTable`, its variable in the shared Lambda configuration, and the access for the web Lambda and the background job Lambda, as decision 5 describes; verify `npm test` in `infra-cdk/` passes, and the keys, the index, and the expiry attribute are the same as in `db/table-definitions.ts`
- [x] 2.4 In `docs/constitution.md`, add one line to "Backend Repositories": Mastra memory uses its own storage adapter, as decision 8 describes

## 3. Assistant Agent

- [x] 3.1 Install `@mastra/memory` and `@mastra/dynamodb` as `dependencies` in `backend/package.json`; verify `npm ci` succeeds, and `npm test -- src/mastra` passes
- [x] 3.2 Add `mastra/agents/assistant-agent.test.ts` with the six cases from decision 9; verify it fails because the agent does not exist
- [x] 3.3 Add `mastra/agents/assistant-agent.ts` with the ID `assistant-agent`, the 11 tools, the shared parts from group 1, and the memory as a required parameter; verify the tests from task 3.2 pass

## 4. Agent Memory

- [x] 4.1 Add `mastra/agents/agent-memory.test.ts` with the cases from decision 9; verify it fails because the function does not exist
- [x] 4.2 Add `mastra/agents/agent-memory.ts` with `createAgentMemory`, as decisions 4 and 6 describe; verify the tests from task 4.1 pass

## 5. Mastra Studio

- [x] 5.1 Move the two chat history defaults from `dependencies/ai.ts` to `dependencies/ai-defaults.ts`, and add the default for `CHAT_THREAD_TTL_SECONDS`; add the variable as a comment to `backend/.env.example` and `backend/.env.test.example`; verify `npm run typecheck` passes
- [x] 5.2 In `dependencies/mastra.ts`, resolve the model and its settings once for both agents, create the memory with the document client of the project, and register the assistant agent; verify `npm run typecheck`, `npm run lint`, and `npm run depcruise` pass
- [x] 5.3 With Playwright and a real model, do the five steps of the check in Mastra Studio from decision 9; verify each expected result, and report the answers of the model

## 6. Integration Check

- [x] 6.1 Run `npm test`, `npm run typecheck`, `npm run format`, `npm run depcruise`, and `npm run build` in `backend/`; verify all pass
- [x] 6.2 Run `grep "^// src/mastra/agents/" dist/*.mjs` after the build; verify it finds only `assistant-prompt.ts` and `create-transaction-prompt.ts`
- [x] 6.3 Run `npm test`, `npm run typecheck`, and `npm run format` in `infra-cdk/`; verify all pass

## Constitution Compliance

- **Backend Repositories, Database Record Hydration, Soft-Deletion, Authentication & Authorization**: exception for Mastra memory, as `design.md` describes
- **Backend Hexagonal Architecture**: complies. The agent and its memory are outbound adapters, and task 5.2 puts the wiring in the composition root
- **Vendor Independence**: complies. Mastra has storage adapters for other databases
- **Configuration**: complies. Tasks 2.1 and 5.1 read the table name and the expiry times from environment variables
- **Test Strategy**: complies. Each new test is next to its source file and comes before the code
- **Code Quality Validation**: complies. Group 6 runs the full validation pipeline in both packages

No other violations.
