# Proposal

## Why

The project moves its AI agents from LangChain to Mastra.
The create-transaction agent already runs in Mastra Studio, the local UI of Mastra, but only the LangChain agent has evals.
Before all eval cases move to Mastra, a small spike must show that Mastra can run them.

Mastra has three parts for evals:

- **Dataset**: a saved list of eval cases
- **Experiment**: one saved run of all cases in a dataset
- **Scorer**: a check that gives the result of a case a score from 0 to 1

## What Changes

- Add a dataset for the create-transaction agent with 3 cases, which are copies of LangChain eval cases
- Keep the cases in code, and add the command `npm run mastra:evals:dataset`, which copies them to the dataset
- Add a Mastra workflow that runs one case: it creates a user with the accounts and categories of the case, and then runs the agent
- Add three scorers: expected tool call, no transaction created, and judge rating
- Show the workflow and the scorers in the existing Mastra Studio (`npm run mastra:dev`)
- Move the function that creates the test data and the judge prompt with its scores from the LangChain evals to their own files, so that the Mastra evals can also use them

**Cases:**

| Case                                                  | Message                                                             | Check                                                                                            |
| ----------------------------------------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Creates expense transaction                           | "bought apples for 10 euro"                                         | The agent calls `create_transaction` with the expected account, category, amount, date, and type |
| Does not create transaction when user has no accounts | "bought apples for 10 euro"                                         | The agent creates no transaction                                                                 |
| Produces description that only lists purchased items  | "bought a used mountain bike and waterproof bike bags for 200 euro" | A judge model rates the description                                                              |

A case passes only with a score of 1, as in the LangChain evals.

**How to run the evals:**

1. Run `npm run mastra:evals:dataset` after a change to the cases
2. Start Mastra Studio with `npm run mastra:dev`
3. Start an experiment in Mastra Studio, or in the terminal with `mastra api experiment run`
4. See the scores and compare experiments in Mastra Studio

**The spike succeeds when:**

- An experiment can start from Mastra Studio and from the terminal
- The experiment runs the Mastra agent with a real model and the development database
- Each case gets a score only from its own check
- All experiments stay saved, and Mastra Studio can compare two of them
- A case with a wrong expected value gets a score of 0

**Out of scope:**

- The other eval cases of the create-transaction agent, and all eval cases of the assistant agent
- A comparison of the LangChain agent with the Mastra agent
- Repeated runs of a case in one experiment
- A command that runs only one case, or that fails when a case fails
- Changes to the cases and checks of the LangChain evals

## Capabilities

### New Capabilities

None. The change adds only a development tool, and the behavior of the app stays the same.

### Modified Capabilities

None.

## Impact

- **Backend code**: new eval code that only Mastra Studio and `npm run mastra:evals:dataset` load
- **Dependency rules**: `backend/src/mastra/evals/` is added to the paths of test code
- **LangChain evals**: they import the moved code, and their behavior does not change
- **Development database**: each case leaves a fake user with its data, and no experiment clears a table
- **Local storage**: `.mastra-db` now contains the dataset and the experiments, not only traces
- **Documentation**: `backend/README.md` describes how to run the evals, and warns that deleting `.mastra-db` also deletes the experiments
- **App, GraphQL API, infrastructure, and npm dependencies**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: the app does not load the eval code, and the dependency rules treat it as test code
- **Backend Repositories**: the test data goes to the database only through repositories
- **Authentication & Authorization**: each case has its own user, and the agent can access only the data of this user
- **Vendor Independence**: the change adds no cloud service
- **Test Strategy**: new tests are next to the code that they test
- **Code Quality Validation**: the full validation pipeline must pass

No violations.
