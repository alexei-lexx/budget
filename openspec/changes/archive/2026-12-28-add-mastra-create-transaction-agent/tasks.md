# Tasks

All paths are relative to `backend/src/`, except where a path starts with `backend/` or `docs/`.
Run all commands in `backend/`.
Follow the `testing` skill for each test.
Decision 10 of `design.md` lists the test cases of the agent.

## 1. Shared Parts

- [x] 1.1 In `backend/sheriff.config.ts`, give `mastra/agents` the tag `type:outbound-adapter:agent`; in `docs/constitution.md`, add Mastra Agents (`src/mastra/agents`) to the outbound adapters; verify `npm run lint` passes
- [x] 1.2 Before the prompt moves, write the current prompt text with and without voice input to files in `tmp/` of the project root; verify both files start with `## Role` and end with the current date section
- [x] 1.3 Add `mastra/agents/create-transaction-prompt.test.ts` with cases for the date, voice input, and no voice input; verify it fails because the function does not exist
- [x] 1.4 Add `mastra/agents/create-transaction-prompt.ts` with `createSystemPrompt` and `VOICE_INPUT_SUBPROMPT`, without Mastra imports, as decision 2 describes; verify `npm test -- src/mastra/agents/create-transaction-prompt.test.ts` passes, and both prompt texts are identical to the files from task 1.2
- [x] 1.5 In `langchain/agents/create-transaction-agent.ts`, use `createSystemPrompt` and remove the old prompt; change the import of `VOICE_INPUT_SUBPROMPT` in the tests of the agent and of the subagent; verify `npm test -- src/langchain/agents` passes with no other change to the tests
- [x] 1.6 Move the `DEFAULT_LANGCHAIN_*` constants from `dependencies/ai.ts` to `dependencies/ai-defaults.ts`, and change the imports in `dependencies/ai.ts` and `test-utils/agent-evals.ts`; verify `npm run typecheck` passes, and `dependencies/ai-defaults.ts` imports nothing

## 2. Tool Call Limit

- [x] 2.1 Add `mastra/agents/limit-tool-calls.test.ts` with a case for each row of the result table in decision 6, two parallel calls, a limit above 1, two tools with different limits, and a tool that does not return `success`; run the invalid input case through a small agent with `MockLanguageModelV4`, as decision 10 describes; verify it fails because the function does not exist
- [x] 2.2 Add `mastra/agents/limit-tool-calls.ts` as decision 6 describes; verify `npm test -- src/mastra/agents/limit-tool-calls.test.ts` passes

## 3. Mastra Agent

- [x] 3.1 Add `mastra/agents/create-transaction-agent.ts` with the prompt, the option `testOnlyPromptCacheIsolationPrefix`, the six tools, and the ID `create-transaction-agent`; verify `npm run typecheck` passes
- [x] 3.2 Add `requestContextSchema` as decision 7 describes; verify `npm run typecheck` passes
- [x] 3.3 Add `defaultOptions` as decisions 4 and 5 describe; verify `store: false` in the trace in task 5.4
- [x] 3.4 Wrap `create_transaction` with `limitToolCalls` in a `tools` function; verify with the tests from task 3.6
- [x] 3.5 Add the `afterToolCall` hook as decision 6 describes; verify with the tests from task 3.6
- [x] 3.6 Add `mastra/agents/create-transaction-agent.test.ts` with the agent cases from decision 10; verify `npm test -- src/mastra/agents` passes, and a test fails after each of these temporary changes: no call limit, `tools` as an object, no `afterToolCall` hook, a fixed `isVoiceInput`

## 4. Mastra Studio

- [x] 4.1 Install `@ai-sdk/openai`, `@mastra/observability`, and `@mastra/libsql`, and move `ai` and `@ai-sdk/amazon-bedrock` to `dependencies` in `backend/package.json`; verify `npm ci` succeeds, and `npm test -- src/mastra src/langchain` passes
- [x] 4.2 In `dependencies/mastra.ts`, create the model as decision 3 describes, pass the `LANGCHAIN_*` settings to the agent as decision 4 describes, and register the agent instead of the tools; verify `npm run typecheck`, `npm run lint`, and `npm run depcruise` pass
- [x] 4.3 Add the trace storage to `dependencies/mastra.ts`, the folder to the `premastra:dev` script, `MASTRA_STORAGE_URL` to the `mastra:dev` script, and `.mastra-db` to `backend/.gitignore`, as decision 8 describes; verify `npm run mastra:dev` creates `backend/.mastra-db/libsql.db`, a second start keeps this file, and `git status` does not show it
- [x] 4.4 In `backend/README.md`, describe the request context of the agent with `userId`, `today`, and `isVoiceInput`; verify with Playwright that Mastra Studio lists the agent and its six tools, and that the agent answers when the README steps are followed

## 5. Integration Check

- [x] 5.1 Run `npm test`, `npm run typecheck`, `npm run format`, `npm run depcruise`, and `npm run build`; verify all pass
- [x] 5.2 Run `grep "^// src/mastra/agents/" dist/*.mjs` after the build; verify it finds only `create-transaction-prompt.ts`
- [x] 5.3 In Mastra Studio, send each message from the manual check table in decision 10 to one Bedrock model; verify each expected result, and verify that the trace shows the model calls, the tool calls, and the reasoning
- [x] 5.4 Select an OpenAI model in the model picker and send the same messages; verify each expected result, the reasoning, and `store: false` in the trace, and verify that "reset" returns to the Bedrock model

## Constitution Compliance

- **Vendor Independence**: complies. Task 4.2 selects the model provider with a setting, and task 4.3 stores the traces in a local file
- **Backend Hexagonal Architecture**: complies. Task 1.1 adds the new folder to Sheriff and to the constitution, and task 4.2 puts the wiring in the composition root
- **Authentication & Authorization**: complies. The user ID comes only from the request context, and task 3.6 tests that the service gets it
- **Result Pattern**: not affected. The services and tools do not change
- **Test Strategy**: complies. Each new test is next to its source file, and the tests come before the code, except the agent tests in task 3.6, which replace removed tests
- **Code Quality Validation**: complies. Task 5.1 runs the full validation pipeline
- No violations
