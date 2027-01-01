# Tasks

All paths are relative to `backend/`, except `tmp/`, which is in the root of the project.
Run all commands in `backend/`.
The change has no new code, so it has no new unit tests.

## 1. Preparation

- [x] 1.1 Verify that `.env` and `.env.test` have the same values for `LANGCHAIN_MODEL_ID`, `LANGCHAIN_MAX_TOKENS`, `LANGCHAIN_TEMPERATURE`, `LANGCHAIN_TIMEOUT`, and `EVAL_JUDGE_MODEL_ID`, or that both files leave them out
- [x] 1.2 Run `npm run db:start` and `npm run phoenix:start`; verify that the Phoenix UI opens on http://localhost:4104, and that the test tables exist
- [x] 1.3 Run `npm run test:evals -- create-transaction-agent -t "creates expense transaction"`; verify that the Phoenix traces contain the calls of `create_transaction` and the saved transactions
- [x] 1.4 If the traces do not contain the saved transactions, stop and ask for a decision

## 2. LangChain

- [x] 2.1 Run `EVAL_EXPERIMENT_NAME=compare-langchain PHOENIX_TEST_REPETITIONS=4 npm run test:evals -- create-transaction-agent`, with no other eval at the same time; verify that Phoenix has 4 results for each of the 40 cases
- [x] 2.2 Calculate the pass rate; if it is below 90%, or if provider errors affect many cases, stop and ask for a decision
- [x] 2.3 Write a temporary script in `tmp/` that exports the LangChain results, as decision 3 describes; verify that the list has 160 entries

## 3. Mastra

- [x] 3.1 Run `npm run mastra:evals:dataset`; verify that the dataset `create-transaction` has 40 cases
- [x] 3.2 Start Mastra Studio with `npm run mastra:dev`, and start the first experiment with `npx mastra api --url http://localhost:4105 experiment run create-transaction '{"targetType":"workflow","targetId":"create-transaction-eval","name":"compare-mastra-1","maxConcurrency":2}'`; verify that all 40 cases are complete, and that each case has exactly one score
- [x] 3.3 If provider errors affect many cases, stop and ask for a decision
- [x] 3.4 Run the experiments `compare-mastra-2`, `compare-mastra-3`, and `compare-mastra-4` in the same way, each one after the previous one is complete; verify that each has 40 complete cases with one score
- [x] 3.5 Export the Mastra results with the temporary script; verify that the list has 160 entries

## 4. Check and report

- [x] 4.1 Check each of the 320 results by hand, as decision 3 describes; verify that each entry is marked as valid or invalid
- [x] 4.2 Find the cause of each failed eval and each invalid result in the traces, as decision 4 describes; verify that each one has exactly one cause
- [x] 4.3 Count the calls with `categoryId: null` for each agent, and check whether the transaction was saved
- [x] 4.4 Write `evidence.md` in the folder of this change, as decision 5 describes; verify that the table has 40 rows, and that its sums are equal to the totals
- [x] 4.5 Add new findings that affect later steps to the roadmap in `proposal.md`
- [x] 4.6 Delete the temporary script and the exported lists from `tmp/`

## 5. Final check

- [x] 5.1 Run `npx prettier --check openspec/` in the root of the project; verify that it reports no problems
- [x] 5.2 Verify that `git status` shows changes only in the folder of this change

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies, because no code changes
- **Authentication & Authorization**: complies, because the evals use only fake users
- **Test Strategy**: complies, because the change has no code that needs a unit test
- **Code Quality Validation**: complies, because only documents change, and task 5.1 checks their format

No violations.
