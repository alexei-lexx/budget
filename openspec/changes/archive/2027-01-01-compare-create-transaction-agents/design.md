# Design

## Context

See `proposal.md` for the motivation and the success criteria.
All paths below are relative to `backend/`, except `tmp/`, which is in the root of the project.

- Both agents use the same system prompt and the same tool definitions, so a difference comes from the framework or from chance
- The LangChain evals run one case at a time and can repeat each case with `PHOENIX_TEST_REPETITIONS`
- A Mastra experiment runs each case once, and 5 cases at the same time by default
- The evals check the tool calls of the agent, or ask a judge model; they do not check the saved transaction
- The LangChain evals clear the tables of the test database before each case, so the database does not keep the transactions
- In the November baseline, the LangChain agent passed 96.8% of 156 case runs

## Goals / Non-Goals

**Goals:**

- Get comparable scores without a change to the evals
- Separate mistakes of the model from failures of Mastra

**Non-Goals:**

- Proof that the two agents have exactly the same quality; with 160 case runs for each agent, only a drop from about 97% to about 89% is reliably visible
- A reusable tool for comparisons

## Decisions

### 1. LangChain runs first, and nothing runs in parallel with it

1. LangChain: one command with 4 repetitions
2. Mastra: 4 experiments, one after the other

- LangChain shows first which cases are unstable, and whether the setup gives a normal result
- If LangChain passes less than 90% of its case runs, the work stops for a decision, because the setup is then different from November
- All runs use the same commit and the same models, and take place on the same day if possible, because the provider can change a model

Alternative: run both at the same time.
Rejected, because they share the rate limit of the model provider.

### 2. A Mastra experiment runs 2 cases at the same time

The request that starts an experiment contains `"maxConcurrency": 2`.
The next experiment starts only when the previous one is complete.

Alternatives:

- **5 cases, the default of Mastra**: rejected, because it makes a rate limit more likely
- **1 case, as in LangChain**: possible, but it takes longer; it is the fallback if a rate limit occurs with 2 cases

### 3. The manual check reads the recorded tool results

| Agent     | Source of the transactions                     |
| --------- | ---------------------------------------------- |
| LangChain | Tool results in the Phoenix traces             |
| Mastra    | `toolCalls[].result` in the experiment results |

A temporary script in `tmp/` exports one list for each agent.
Each entry contains the case, the repetition, the message, the accounts and categories, the eval score, all calls of `create_transaction`, and their results.
The script only collects the data, and the check itself is manual.

A result is valid in these cases:

- **32 cases that expect a transaction**: exactly one transaction was saved, and its account, amount, category, date, type, and description fit the message and the case
- **8 cases that expect no transaction**: no transaction was saved

The manual check does not change an eval score.
The report shows both, because a case can pass the eval although nothing was saved.

Before the full LangChain run, a run of a few cases must show that the traces contain the saved transactions.

Alternatives:

- **Read the database**: rejected, because the LangChain evals clear it
- **A new check in both evals**: rejected, because it changes the evals, and the LangChain evals go away in step 14 of the roadmap

### 4. Each problem gets one cause

| Cause      | Example                                               | Blocks step 11 |
| ---------- | ----------------------------------------------------- | -------------- |
| Model      | The agent counts the transactions of an account wrong | No             |
| Mastra     | A correct call is rejected, lost, or runs twice       | Yes            |
| LangChain  | A corrected call is blocked after a rejected one      | No             |
| Eval setup | The judge gives no rating, or the provider fails      | No             |

- A case that fails in most Mastra runs but passes in most LangChain runs needs a check of the traces before it gets the cause "Model"
- In "leaves category blank when no match", `categoryId: null` passes the LangChain eval and fails the Mastra eval; this is a difference of the evals, not a failure of Mastra
- The report counts all calls with `categoryId: null` for both agents, and says whether the transaction was saved
- No failed case runs again to get a better score
- If a rate limit or another provider error affects many cases, the work stops for a decision

### 5. `evidence.md` contains the result, not the raw data

It contains:

1. One sentence with the number of runs, the agent model, and the judge model
2. The total eval score and the number of valid results for each agent
3. A table with one row for each of the 40 cases: eval passes and valid results of each agent, out of 4
4. Each failed eval and each invalid result: message, expected result, actual call, saved transaction, and cause
5. The calls with `categoryId: null`
6. The conclusion: whether step 11 can start, and why

The raw data stays in Phoenix, in `.mastra-db`, and in `tmp/`, and is not committed.
It can disappear, so each problem in `evidence.md` must be clear without it.

## Risks / Trade-offs

- [A rare failure of Mastra does not occur in 4 runs] → Accepted; more runs cost more, and step 11 adds its own tests
- [A manual check of 320 results can miss a mistake] → The list shows the expected values next to the saved transaction
- [In 26 cases, the Mastra agent gets the real date, and the LangChain agent gets 2000-01-02] → The manual check compares the date with the date that the agent got
- [The judge sees a different text format for each agent] → This affects only 3 cases, and the manual check also reads their descriptions
- [The LangChain evals clear the application tables of the test database] → They use the tables with the prefix `_test_`, not the development tables

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies, because no code changes
- **Authentication & Authorization**: complies, because each agent gets the ID of a fake user and can access only the data of this user
- **Code Quality Validation**: complies, because only documents change, and Prettier checks their format

No violations.
