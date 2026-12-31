# Design

## Context

See `proposal.md` for the motivation, the 3 cases, and the success criteria.
All paths below are relative to `backend/`.

- `npm run mastra:dev` starts Mastra Studio, which loads `src/mastra/index.ts`
- `src/mastra/index.ts` gets the Mastra instance with both agents from `src/dependencies/mastra.ts`
- Mastra Studio saves its data in the file `.mastra-db/libsql.db`, which now contains only traces
- The create-transaction agent reads accounts and categories from DynamoDB, so the data of a case must be there before the agent runs
- `src/test-utils/agent-evals.ts` contains the helpers of the LangChain evals, including `seedDatabase`, which creates this data
- `seedDatabase` is not exported, and its file also loads Vitest, Phoenix, and LangChain, which Mastra Studio does not need

## Goals / Non-Goals

**Goals:**

- Copy the 3 LangChain cases without a change to their messages, accounts, categories, expected values, and checks
- Set a fixed date only in a case that checks the date
- Give the same score values as the LangChain evals, so that a later change can compare the results
- Test the same create-transaction agent that a person can chat with in Mastra Studio
- Run the 3 cases at the same time without an effect on each other
- Never load the eval code in the app

**Non-Goals:**

- Delete the fake users and their data after an experiment

## Decisions

### 1. An experiment runs a workflow, not the agent

An experiment sends each case to a target, which can be an agent or a workflow.
The target is a new workflow, `create-transaction-eval`:

```text
case from the dataset
  |
  v
workflow create-transaction-eval
  1. create a fake user with a new ID
  2. create the accounts and categories of the case for this user
  3. run the create-transaction agent for this user, with the message of the case
  4. return the reply of the agent and the tool calls with arguments and results
  |
  v
scorer of the case --> score from 0 to 1, saved in the experiment
```

**User:** Mastra runs up to 5 cases at the same time.
Each case has its own user, so the cases cannot see the data of each other, and the workflow does not clear tables.
Accounts and categories can have the same IDs in each run, because their table keys also contain the user ID.
The expected values of a case can thus contain fixed IDs.

**Date:** the agent gets the current date, unless the `world` of the case has the field `today`.
Only the first case has this field, because it checks the date of the created transaction.
It has the date `2000-01-02` in its input and in its expected values, as in the LangChain evals.

**Database:** Mastra Studio runs the workflow, also when an experiment starts from the terminal.
All experiments thus use the development tables from `.env`.

Alternatives:

- **The agent as the target**: rejected, because nothing then creates the data of the case before the agent runs

### 2. The cases are in code, and `npm run mastra:evals:dataset` copies them to the dataset

The command creates the dataset `create-transaction` if it does not exist.
It then finds each case in the dataset by its name, and adds, updates, or deletes only the cases that differ.
An updated case keeps its ID in the dataset, so Mastra Studio can still compare it with older experiments.

The command writes to `.mastra-db/libsql.db`, the same file that Mastra Studio uses.
It does not use DynamoDB, and it does not need a running Mastra Studio.
A change that a person makes to a case in Mastra Studio is lost when the command runs again.

The dataset has a `metadata` field for each case, and the name of the case is in this field.

Alternatives:

- **Cases only in Mastra Studio**: rejected, because git then does not contain them
- **The name in the `externalId` field**: rejected, because Mastra gives an error when a case with a known `externalId` has new content

### 3. Each case names its scorer

A case in the code has its input, its expected values, and the ID of its scorer:

```ts
{
  name: "creates expense transaction",
  input: {
    world: { today: "2000-01-02", accounts: [...], categories: [...] },
    message: "bought apples for 10 euro",
  },
  groundTruth: {
    toolCalls: [{ name: "create_transaction", args: { amount: 10, date: "2000-01-02", ... } }],
  },
  scorerIds: ["tool-calls-match"],
}
```

`groundTruth` and `scorerIds` are Mastra fields.
Mastra runs only the scorers in `scorerIds` for this case.

| Case                                                  | Scorer               | Score                                                                |
| ----------------------------------------------------- | -------------------- | -------------------------------------------------------------------- |
| Creates expense transaction                           | `tool-calls-match`   | 1 if the agent makes each expected tool call, otherwise 0            |
| Does not create transaction when user has no accounts | `no-forbidden-tools` | 1 if the agent calls no forbidden tool, otherwise 0                  |
| Produces description that only lists purchased items  | `judge-rating`       | 0, 0.25, 0.5, 0.75, or 1 for a rating from 1 to 5 by the judge model |

The scorers follow the rules of the LangChain evals:

- `tool-calls-match` compares only the arguments that the case lists, and allows other tool calls
- In `tool-calls-match`, each tool call of the agent matches only one expected call
- `no-forbidden-tools` looks only for calls of the tools that the case forbids
- `judge-rating` uses the same prompt, the same score for each rating, and the same model setting `EVAL_JUDGE_MODEL_ID`
- The judge model gets the same information: the message, the tool calls with arguments and results, and the answer

The judge model, the prompt, and the score for each rating move from `agent-evals.ts` to `judge.ts`, and both evals import them.
Mastra Studio shows the score of each case, and for `judge-rating` also the reason that the judge model gives.

A person can also select scorers when an experiment starts, but these replace the scorers of all cases.
The `Scorers` field in Mastra Studio must thus stay empty, and the input of `mastra api experiment run` must not contain `scorerIds`.

Alternatives:

- **All scorers for all cases**: rejected, because each scorer then also scores cases that it cannot check
- **The scorers of the package `@mastra/evals`**: rejected, because its scorer for tool calls gives a wrong result when a case lists only some arguments, and the package is a new dependency

### 4. The eval code is in `src/mastra/evals/`

```text
package.json                              adds the command mastra:evals:dataset
.dependency-cruiser.ts                    adds src/mastra/evals/ to the paths of test code
eslint.config.mjs                         adds the same path
README.md                                 describes how to run the evals
src/dependencies/mastra.ts                only a comment changes: the storage is not only for traces
src/test-utils/agent-evals.ts             imports the code that moves to seed-database.ts and judge.ts
src/mastra/
  agents/
    assistant-agent.ts                    only the types change: they are now explicit
    create-transaction-agent.ts           the same change, and exports the ID of the agent for the workflow
  index.ts                                adds the workflow and the scorers to Mastra Studio
  evals/
    seed-database.ts                      seedDatabase and testId, moved from agent-evals.ts
    judge.ts                              the judge model, the prompt, and the score for each rating, moved from agent-evals.ts
    eval-case.ts                          the type of a case, and the IDs of the scorers
    eval-output.ts                        the output that the scorers get
    create-transaction-cases.ts           the 3 cases
    create-transaction-workflow.ts        the workflow
    scorers/
      judge-rating.ts                     the scorer that asks the judge model
      no-forbidden-tools.ts               the scorer for forbidden tool calls
      tool-calls-match.ts                 the scorer for expected tool calls
    sync-dataset.ts                       the file that mastra:evals:dataset runs
```

The LangChain evals import the shared code from `src/mastra/evals/`, so it can stay there when the project removes the LangChain evals.
`testId` makes the fixed IDs of the cases.
`agent-evals.ts` continues to export it, so the two files with the LangChain cases do not change.

Both agents now have explicit types, because the type check of each `new Agent()` call otherwise takes over 10 seconds.
The behavior of the agents does not change.

The evals are test code, and they use the fake users, accounts, and categories from `src/test-utils/`.
dependency-cruiser and the Sheriff plugin of ESLint know test code by its path, so both get the path `src/mastra/evals/`.
The app does not load `src/mastra/index.ts`, so it never loads the eval code.

### 5. Unit tests only for code that gives the same result each time

- Unit tests check `tool-calls-match`, `no-forbidden-tools`, and `sync-dataset.ts`
- Experiments check the workflow and `judge-rating`, because these need a real model

## Risks / Trade-offs

- [A person selects scorers when an experiment starts, and each case then gets the wrong checks] → The README tells the reader to keep the `Scorers` field empty
- [Mastra Studio shows a case as succeeded when it ran without an error, also with a score of 0] → Accepted, because this is the standard behavior of Mastra, and a person runs an experiment to see the scores
- [Fake users stay in the development tables] → Accepted, because each query contains the user ID, so other users never see this data
- [A person deletes `.mastra-db` to remove traces, as the README describes, and also deletes the experiments] → The README gets a warning
- [The model provider can reuse its prompt cache from an earlier run, which the LangChain evals prevent] → Accepted, because the cache changes the cost and the speed, not the prompt
- [A dataset cannot contain an expected argument with the value `undefined`, because it stores JSON] → None of the 3 cases needs it, but the LangChain case "leaves category blank when no match" does, so this needs a solution before that case moves

## Migration Plan

- No deployment is necessary, because the change affects only local tools
- To roll back, revert the change and delete the dataset in Mastra Studio

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies, because the app does not load the eval code, and `src/mastra/evals/` is test code
- **Backend Repositories**: complies, because the workflow writes the data of a case only through repositories
- **Authentication & Authorization**: complies, because the agent tools get the user ID from the request context, not from the model
- **Vendor Independence**: complies, because the change adds no cloud service
- **Test Strategy**: complies, because each unit test is next to its source file
- **Code Quality Validation**: complies, because the full validation pipeline runs before completion

No violations.
