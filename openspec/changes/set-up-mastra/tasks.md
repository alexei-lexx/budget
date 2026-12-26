# Tasks

All paths are relative to `backend/src/`, except where a path starts with `backend/`, `docs/`, or `scripts/`.
Run all commands in `backend/`, except where a task says something different.
Follow the `testing` skill for each test.

## 1. Dependencies

- [x] 1.1 Install `@mastra/core` as a dependency and `mastra` as a development dependency; add Mastra to the AI Agents technology in `docs/constitution.md`; verify `npm ci`, `npm run typecheck`, and `npm test` pass

## 2. Shared Output Format and Account Schema

- [x] 2.1 Add `agent-dtos/tool-output.ts` with `toToolOutput` and `toolOutputSchema` as design.md decision 4 describes; use `toToolOutput` in `langchain/tools/with-model-output.ts` and remove its private type and function; add the output format to Agent DTOs in `docs/constitution.md`; verify `npm test -- src/langchain/tools/with-model-output.test.ts` passes without a change to the test
- [x] 2.2 Add `accountDtoSchema` to `agent-dtos/account-dto.ts` and infer the type `AccountDto` from it; verify `npm test -- src/agent-dtos/account-dto.test.ts` passes without a change to the test, and `npm run typecheck` passes

## 3. Mastra Tool

- [x] 3.1 Add `mastra/tools/get-accounts.test.ts` with these cases: the service gets the user ID and the scope, the output has only the account DTO fields, a service failure returns `{ error, success: false }`, and a missing or invalid user ID returns a validation error and does not call the service; verify the test fails because the tool does not exist
- [x] 3.2 Add `mastra/tools/get-accounts.ts` as design.md decisions 3, 4, and 5 describe; in `backend/sheriff.config.ts`, give `mastra/tools` the tag `type:inbound-adapter:agent`; add Mastra Agent Tools to Inbound Adapters in `docs/constitution.md`; verify `npm test -- src/mastra/tools/get-accounts.test.ts` and `npm run lint` pass

## 4. LangChain Tool

- [x] 4.1 Before the tool changes, add two cases to `langchain/tools/get-accounts.test.ts`: a service failure returns the failure, and an invalid scope throws and does not call the service; verify `npm test -- src/langchain/tools/get-accounts.test.ts` passes with the current tool
- [x] 4.2 Add `langchain/tools/to-langchain-tool.test.ts` with these cases: the name, description, and input schema come from the Mastra tool, the agent context becomes the request context, the output is returned without changes, a validation error is thrown, and a thrown error is thrown without changes; verify the test fails because the wrapper does not exist
- [x] 4.3 Add `langchain/tools/to-langchain-tool.ts` as design.md decision 6 describes; verify `npm test -- src/langchain/tools/to-langchain-tool.test.ts` passes
- [x] 4.4 In `langchain/tools/get-accounts.test.ts`, change each expected `Result` to the plain object: the two existing cases and the service failure case from task 4.1; verify these three cases fail with the current tool
- [x] 4.5 In `langchain/tools/get-accounts.ts`, make the tool from the Mastra tool with `toLangChainTool` and keep the function name `createGetAccountsTool`; verify `npm test -- src/langchain` passes, and `git diff mastra -- src/langchain/agents` shows no change

## 5. Mastra Instance and Mastra Studio

- [x] 5.1 Add `dependencies/mastra.ts` and `mastra/index.ts` as design.md decision 2 describes; verify `npm run typecheck` passes, and an import of `dependencies/mastra.ts` in a process without the variables from `.env` succeeds
- [x] 5.2 In `backend/sheriff.config.ts`, give `mastra` the tag `type:entry-point`; add `src/mastra` to Entry Points in `docs/constitution.md`; verify `npm run lint` passes, and it fails for a temporary import of `mastra/index.ts` in `langchain/agents/assistant-agent.ts`
- [x] 5.3 Add the npm scripts `premastra:dev` and `mastra:dev` as design.md decision 8 describes; add `.mastra` to `backend/.gitignore` and to the ignored folders in `backend/eslint.config.mjs`; add `# MASTRA_PORT=4105` to `backend/.env.example`; verify `npm run mastra:dev` starts Mastra Studio on `http://localhost:4105`, the port accepts connections only from the local machine, `MASTRA_PORT=4109 npm run mastra:dev` uses port `4109`, and `npm run lint` and `npm run prettier` pass while the `.mastra` folder exists
- [x] 5.4 In `backend/README.md`, describe how to start Mastra Studio, where to find a user ID, and how to enter it in "Request context"; add Mastra Studio to Local Services in `docs/constitution.md`; verify with Playwright that these steps work as written: `get_accounts` returns the accounts of the user for a valid user ID, and shows a validation error without a user ID

## 6. Worktree Port

- [x] 6.1 In `scripts/worktree-add.sh`, add port `41n5` for Mastra Studio: the port variable, the comment about the ports of a slot, the check for busy ports, `MASTRA_PORT` in `backend/.env`, and the summary; in `docs/worktrees.md`, add Mastra Studio to the port table and change the spare ports to `41n6` to `41n9`; verify with a temporary worktree that its `backend/.env` has the correct `MASTRA_PORT` and the summary shows the URL, then remove the worktree with `scripts/worktree-remove.sh` and delete its branch

## 7. Integration Check

- [x] 7.1 Run `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise`; verify all pass
- [x] 7.2 Run `npm run build`; verify it passes, the web bundle and the background job bundle are each about 0.4 MB larger than on the `mastra` branch, and Node.js can import both bundles from `backend/dist`
- [x] 7.3 Run `npm run test:evals` with a real model; verify the cases that expect a call of `get_accounts` pass, and no other case fails that passes on the `mastra` branch

## Constitution Compliance

- **Backend technologies**: complies. Task 1.1 adds Mastra to the constitution
- **Backend Hexagonal Architecture**: complies. Tasks 3.2 and 5.2 add the new folders to the Sheriff config and to the constitution, and task 5.1 puts the wiring in the composition root
- **Result Pattern**: complies. The service still returns a `Result`, and task 3.2 converts it at the boundary
- **Authentication & Authorization**: complies. Tasks 3.1 and 4.2 test that the user ID comes only from the request context
- **Test Strategy**: complies. Each new test is next to its source file, and tasks 3.1, 4.2, and 4.4 change the tests before the code
- **Code Quality Validation**: complies. Task 7.1 runs the full validation pipeline
- No violations
