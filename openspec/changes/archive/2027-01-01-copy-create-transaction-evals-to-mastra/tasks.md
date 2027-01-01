# Tasks

All paths are relative to `backend/`, except `tmp/`, which is in the root of the project.
Run all commands in `backend/`.
Follow the `testing` skill for each unit test.

## 1. Marker for `undefined`

- [x] 1.1 In `src/mastra/evals/undefined-marker.test.ts`, add cases: `replaceUndefined` replaces `undefined` in nested objects and arrays, `restoreUndefined` restores it, and both keep `null` and other values; verify they fail before task 1.2
- [x] 1.2 Create `replaceUndefined` and `restoreUndefined` in `src/mastra/evals/undefined-marker.ts`, as decision 1 describes; verify `npm test -- src/mastra/evals/undefined-marker.test.ts` passes
- [x] 1.3 In `src/mastra/evals/sync-dataset.test.ts`, add a case with `undefined` in `input` and `groundTruth`: the dataset contains the marker, and a second run changes nothing; verify it fails before task 1.4
- [x] 1.4 In `src/mastra/evals/sync-dataset.ts`, use `replaceUndefined` for `input` and `groundTruth`; verify `npm test -- src/mastra/evals/sync-dataset.test.ts` passes
- [x] 1.5 In `src/mastra/evals/scorers/tool-calls-match.test.ts`, add cases for an expected argument with the marker: the score is 1 when the agent does not send the argument, and 0 when it sends `null`; verify that the first case fails before task 1.6
- [x] 1.6 In `src/mastra/evals/scorers/tool-calls-match.ts`, use `restoreUndefined` before the schema check of `groundTruth`; verify `npm test -- src/mastra/evals/scorers` passes

## 2. Workflow

- [x] 2.1 In `src/mastra/evals/create-transaction-workflow.ts`, add `world.transactions` and `isVoiceInput` to the input, and give `isVoiceInput` to the agent, as decision 2 describes; verify `npm run typecheck` passes
- [x] 2.2 In the same file, use `restoreUndefined` before the schema check of the input, and keep the type `CreateTransactionEvalInput` exact; verify `npm run typecheck` passes, and that it reports an error for a case with a wrong field type

## 3. First case with `undefined`

This group checks the marker with a real model before the other cases follow.

- [x] 3.1 Copy the cases "leaves category blank when no match" and "selects most used account overall" to `src/mastra/evals/create-transaction-cases.ts`, and run `npm run mastra:evals:dataset` two times; verify the first run adds 2 cases, and the second run reports no changes
- [x] 3.2 Start Mastra Studio and run an experiment; verify each of the 5 cases has exactly one score, and the past transactions in the development database have no description
- [x] 3.3 If a check in this group fails because of the marker, stop and ask for a decision

## 4. Other cases

- [x] 4.1 Copy the other 26 cases with expected tool calls to `src/mastra/evals/create-transaction-cases.ts`; verify the file has 29 cases with the scorer `tool-calls-match`
- [x] 4.2 Copy the other 7 cases in which the agent must not create a transaction; verify the file has 8 cases with the scorer `no-forbidden-tools`
- [x] 4.3 Copy the other 2 cases with criteria for the judge; verify the file has 3 cases with the scorer `judge-rating`
- [x] 4.4 Write a temporary script in `tmp/` that compares the LangChain cases in `src/langchain/agents/create-transaction-agent.eval.test.ts` with the Mastra cases in `src/mastra/evals/create-transaction-cases.ts`, as decision 4 describes; verify it finds 40 cases with the same names in both files, reports no other differences, and reports a difference when a value of one case is changed for a test
- [x] 4.5 Verify that exactly 14 cases have `today`: the 7 cases that check the date, and the 8 cases with past transactions, with one case in both groups
- [x] 4.6 Verify that `git status` shows no change in `src/langchain/` and `src/test-utils/`

## 5. Experiment

This group uses a real model and the development database.

- [x] 5.1 Run `npm run mastra:evals:dataset`; verify the dataset has 40 cases
- [x] 5.2 Start an experiment with the command in `README.md`; verify all 40 cases run without an error, and each case has exactly one score, from its own scorer
- [x] 5.3 For each score below 1, read the trace and compare the case with the LangChain case; verify the explanation is a mistake in the copy or a wrong answer of the agent
- [x] 5.4 If task 5.3 finds a mistake in the copy, fix it and repeat tasks 5.1 to 5.3
- [x] 5.5 Write the model ID, the number of cases for each score, and the explanation of each score below 1 to `evidence.md` in the folder of this change
- [x] 5.6 Delete the temporary script from `tmp/`

## 6. Integration check

- [x] 6.1 Run `npm test`; verify all tests pass
- [x] 6.2 Run `npm run typecheck`; verify it reports no errors
- [x] 6.3 Run `npm run format`; verify it reports no remaining lint issues
- [x] 6.4 Run `npm run depcruise`; verify it reports no dependency violations

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies, because the change is only in `src/mastra/evals/`, and task 6.4 checks the dependency rules
- **Backend Repositories**: complies, because past transactions go to the database only through the repository
- **Authentication & Authorization**: complies, because each case keeps its own user
- **Test Strategy**: complies, because each unit test is next to its source file, and the tests come before the code
- **Code Quality Validation**: complies, because group 6 runs the full validation pipeline

No violations.
