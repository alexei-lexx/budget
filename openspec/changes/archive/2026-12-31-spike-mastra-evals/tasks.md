# Tasks

All paths are relative to `backend/`.
Run all commands in `backend/`.
Follow the `testing` skill for each unit test.

## 1. Shared code

- [x] 1.1 Add `src/mastra/evals/` to the paths of test code in the rule `not-to-test-utils` in `.dependency-cruiser.ts`, and to the Sheriff `ignores` in `eslint.config.mjs`; verify `npm run lint` and `npm run depcruise` pass
- [x] 1.2 Move `seedDatabase` and `testId` from `src/test-utils/agent-evals.ts` to `src/mastra/evals/seed-database.ts`, import them in `agent-evals.ts`, and continue to export `testId` there; verify `git diff` shows the same code in the new place, and `npm run typecheck`, `npm run lint`, and `npm run depcruise` pass
- [x] 1.3 Move the judge model, the prompt, and the score for each rating from `src/test-utils/agent-evals.ts` to `src/mastra/evals/judge.ts`, and import them in `agent-evals.ts`; verify `git diff` shows the same text and scores in the new place, and `npm run typecheck` passes
- [x] 1.4 Run the 3 LangChain cases from `proposal.md` with `PHOENIX_TEST_TRACKING=false npm run test:evals -- -t "<case name>"`; verify each case runs and gets a score, and `git status` shows no change to the two `*.eval.test.ts` files

## 2. Scorers

- [x] 2.1 In `src/mastra/evals/scorers/tool-calls-match.test.ts`, add cases for `tool-calls-match`: the score is 1 when the expected call exists, 1 when the agent also makes other calls or sends other arguments, 0 when an expected argument is different, 0 when the expected call is missing, and 0 when the case expects two identical calls but the agent makes only one; verify they fail before task 2.3
- [x] 2.2 In `src/mastra/evals/scorers/no-forbidden-tools.test.ts`, add cases for `no-forbidden-tools`: the score is 1 without a call of a forbidden tool, and 0 with this call; verify they fail before task 2.3
- [x] 2.3 Create `tool-calls-match` and `no-forbidden-tools` in `src/mastra/evals/scorers/`; verify `npm test -- src/mastra/evals/scorers` passes
- [x] 2.4 Create `judge-rating` in `src/mastra/evals/scorers/` with the shared prompt, the shared scores, and the model from `EVAL_JUDGE_MODEL_ID`; verify `npm run typecheck` passes (task 5.1 checks the scorer with a real model)

## 3. Dataset

- [x] 3.1 Create the 3 cases in `src/mastra/evals/create-transaction-cases.ts`; verify each case has the same message, accounts, categories, expected values, and criteria as in `src/langchain/agents/create-transaction-agent.eval.test.ts`, and only the first case has `today`
- [x] 3.2 In `src/mastra/evals/sync-dataset.test.ts`, with an in-memory storage, add cases: the first run creates the dataset with all cases, a second run changes nothing, a changed case is updated and keeps its ID, and a case that is no longer in the code is deleted; verify they fail before task 3.3
- [x] 3.3 Create `src/mastra/evals/sync-dataset.ts`, which exports the sync function, and calls it with the Mastra instance from `resolveMastra()` only when a person runs the file; verify `npm test -- src/mastra/evals/sync-dataset.test.ts` passes
- [x] 3.4 Add the command `mastra:evals:dataset` to `package.json`, with the same storage file as `mastra:dev`; verify that the first run prints 3 added cases, a second run prints no changes, and the command also works when the folder `.mastra-db` does not exist

## 4. Workflow

- [x] 4.1 Create the workflow `create-transaction-eval` in `src/mastra/evals/create-transaction-workflow.ts`, as decision 1 describes; verify `npm run typecheck` and `npm run lint` pass (task 5.1 checks the workflow with a real model)
- [x] 4.2 Add the workflow and the three scorers in `src/mastra/index.ts`, and correct the comment about the storage in `src/dependencies/mastra.ts`; verify with Playwright that Mastra Studio shows the workflow, the three scorers, and the dataset with 3 cases
- [x] 4.3 In the section `Mastra Studio` of `README.md`, describe how to run the evals from Mastra Studio and from the terminal, tell the reader to keep the `Scorers` field empty, and warn that deleting `.mastra-db` also deletes the experiments; verify each documented command runs as written

## 5. Experiments

These tasks use a real model and the development database.

- [x] 5.1 Start an experiment in Mastra Studio with Playwright, with the `Scorers` field empty; verify each of the 3 cases has exactly one score, from its own scorer, and report the answer and the score of each case and the reason of the judge
- [x] 5.2 Check the development tables after task 5.1; verify there is one new user for each case, and the data of other users did not change
- [x] 5.3 Start an experiment in the terminal with `mastra api experiment run`; verify Mastra Studio shows it, and each of the 3 cases has exactly one score, from its own scorer
- [x] 5.4 Compare the experiments from tasks 5.1 and 5.3 in Mastra Studio with Playwright; verify the comparison shows the scores of both experiments for each case
- [x] 5.5 While Mastra Studio runs, change the expected amount of the first case to 11, run `npm run mastra:evals:dataset`, and start an experiment; verify the first case gets a score of 0, then restore the amount and run the command again
- [x] 5.6 While Mastra Studio runs, add a temporary fourth case and run `npm run mastra:evals:dataset`, then remove it and run the command again; verify an experiment after each run has 4 cases and then 3 cases
- [x] 5.7 Restart Mastra Studio; verify it still shows all experiments from this group

## 6. Integration check

- [x] 6.1 Run `npm test`; verify all tests pass
- [x] 6.2 Run `npm run typecheck`; verify it reports no errors
- [x] 6.3 Run `npm run format`; verify it reports no remaining lint issues
- [x] 6.4 Run `npm run depcruise`; verify it reports no dependency violations
- [x] 6.5 Run `npm run build`; verify it completes without errors, and `grep "src/mastra/evals" dist/*.mjs` finds nothing, so the app does not contain the eval code

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies, because task 6.5 checks that the app does not contain the eval code
- **Backend Repositories**: complies, because the workflow writes the data of a case only through repositories
- **Authentication & Authorization**: complies, because the workflow gives the user ID to the agent only in the request context
- **Vendor Independence**: complies, because the change adds no cloud service
- **Test Strategy**: complies, because each unit test is next to its source file, and the tests come before the code
- **Code Quality Validation**: complies, because group 6 runs the full validation pipeline

No violations.
