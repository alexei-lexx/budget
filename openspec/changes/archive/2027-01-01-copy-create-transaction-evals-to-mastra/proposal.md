# Proposal

## Why

The project moves its AI agents from LangChain to Mastra.
The next steps compare the two create-transaction agents, so both need the same eval cases.
The LangChain agent has 40 cases, and the Mastra agent has copies of only 3 of them.

## What Changes

- Copy the other 37 cases of the create-transaction agent to the Mastra evals
- Let a case contain past transactions, because 8 cases need them
- Let a case set the voice input flag, because 9 cases simulate voice input
- Let a case contain `undefined`, which Mastra refuses to save in a dataset

The 3 existing scorers check all 40 cases:

| Scorer               | Cases | Already in Mastra | To copy |
| -------------------- | ----- | ----------------- | ------- |
| `tool-calls-match`   | 29    | 1                 | 28      |
| `no-forbidden-tools` | 8     | 1                 | 7       |
| `judge-rating`       | 3     | 1                 | 2       |

**Why `undefined` matters:**

- The case "leaves category blank when no match" expects that the agent sends no `categoryId`
- Two cases have past transactions without a description; if the field is missing in the case, the test data gets a random product name, which can mislead the agent

The cases keep `undefined`, as in LangChain.
Only the saved copy in the dataset contains the marker `{ "$undefined": true }` in its place.

**The change succeeds when:**

- The dataset contains all 40 cases, with the same content as the LangChain cases
- In one experiment, each of the 40 cases gets exactly one score, from its own scorer
- Each score below 1 has an explanation: a mistake in the copy, which this change fixes, or a wrong answer of the agent, which it only reports

There is no minimum number of passed cases, because the next step measures the quality of the agents over several runs.

**Out of scope:**

- Changes to the LangChain evals, which stay as the baseline
- Changes to the agents, their prompts, and their tools
- The comparison of the two agents
- The eval cases of the assistant agent

## Migration Plan

This section gives the context of this change.
It replaces the plan in `disable-mastra-tool-schema-compat`.

**Done:**

1. **Mastra setup** (`set-up-mastra`, #870): add Mastra and Mastra Studio, and use `get_accounts` in Mastra Studio and in the LangChain agents
2. **Create-transaction tools** (`migrate-create-transaction-tools-to-mastra`, #871): move the other five tools of the create-transaction agent
3. **Create-transaction agent** (`add-mastra-create-transaction-agent`, #872): add the agent to Mastra, and run it only in Mastra Studio with local traces
4. **Assistant tools** (`migrate-assistant-tools-to-mastra`, #874): move the six tools that only the assistant agent uses
5. **Assistant agent with memory** (`add-mastra-assistant-agent-with-memory`, #875): add the assistant agent without its subagent, and keep its memory in DynamoDB
6. **Create-transaction subagent** (`add-mastra-create-transaction-subagent`, #881): connect the create-transaction agent to the assistant agent, and run both only in Mastra Studio
7. **Eval spike** (`spike-mastra-evals`, #884): run 3 eval cases of the create-transaction agent in Mastra Studio
8. **Tool schemas as written** (`disable-mastra-tool-schema-compat`, #887): send the tool schemas to OpenAI models without the changes of Mastra

**This change:**

9. **Create-transaction evals** (`copy-create-transaction-evals-to-mastra`): copy the other 37 eval cases of the create-transaction agent

**Future:**

Each step gets its own proposal, and the order can change.

10. **Create-transaction comparison**: run the evals of the LangChain agent and the Mastra agent several times with the same model, and report the result
    - One run is not enough, because 5 of 156 runs failed in the LangChain baseline of 2026-11-06
    - The LangChain agent needs a new baseline, because the old one has 39 cases and uses an older commit
    - The LangChain evals treat `categoryId: null` as a missing category, but the LangChain agent rejects the call and then blocks the corrected one; the case "leaves category blank when no match" can thus pass when nothing was saved
    - The Mastra agent accepts `null` and saves the transaction, but its eval gives a score of 0, so the report must count the calls with `null` for both agents
    - In 26 cases, the Mastra agent gets the real date, and the LangChain agent gets 2000-01-02
11. **Create-transaction agent in the app**: implement the agent port with Mastra, add LangSmith tracing, and connect the service that creates a transaction from text
    - After this step, only the text field on the Transactions page uses a Mastra agent
    - The Assistant page and Telegram use the LangChain assistant with its LangChain subagent until step 13
    - Mastra returns a blocked second call of `create_transaction` as a failure, so the service must not report a failure when the first call saved the transaction
    - The text of a Mastra result joins the text of all steps, so the answer must come from the last step
    - A LangSmith failure must not delay or fail a request (#781)
    - The Lambda bundles must not contain the LibSQL storage, which only Mastra Studio needs
    - The size and the cold start of the Lambdas need a check, because the bundles contain LangChain and Mastra until step 14
12. **Assistant evals and comparison**: move the 8 eval cases of the assistant agent, and compare the LangChain agent with the Mastra agent
    - The traces must show whether the assistant agent adds instructions to the subagent, and whether they cause wrong transactions
13. **Assistant agent in the app**: connect the assistant service to the Mastra agent, and replace the `ChatMessages` history with Mastra memory
    - The thread ID must be `<user ID>:<session ID>` with the ID of the signed-in user; the app uses it only internally, and the client sees only the session ID
    - In production, the Lambdas must read `CHAT_THREAD_TTL_SECONDS` from the SSM Parameter Store, like the other chat settings in `bootstrap.ts`
    - A run fails when an answer with its tool results is larger than 400 KB, the item limit of DynamoDB, so this step must handle that case; the tool results of the subagent are part of this size
    - The agent trace must contain the steps of the subagent, also when the subagent fails
    - A fast follow-up question can miss the last answer, because DynamoDB updates the index with a short delay, so this needs a check on AWS
14. **Removal of LangChain**: delete the LangChain agents, tools, and dependencies, the Phoenix evals, and the `ChatMessages` table with its repository
15. **MCP server**: use the same tool definitions for the agents and the MCP server, with a wrapper for guide tokens
    - In the update tools, a field that is not sent does not change, and `null` clears the value
    - With OpenAI models, this needs the option of step 8 or Mastra 1.92

**When Mastra 1.92 is released:** update Mastra, and remove the option of step 8.
This can happen between any two steps.

**Rule for the next proposal:** the proposal of each later step must contain an updated copy of this migration plan and of this rule.
The update does the following:

- Names the change whose plan it replaces
- Moves finished steps to "Done", with the change name and the pull request number
- Moves the step of the new proposal to "This change"
- Adds new findings to the future steps, and keeps the notes that still apply

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
The change affects only a development tool, so the behavior of the app stays the same, and the change sets `skip_specs: true`.

## Impact

- **Backend code**: only the eval code in `backend/src/mastra/evals/`
- **Mastra Studio**: the dataset `create-transaction` has 40 cases, and 3 of them show the marker `{ "$undefined": true }`
- **Cost and time**: an experiment runs the agent 40 times instead of 3 times
- **Development database**: each experiment leaves 40 fake users with their data
- **LangChain evals, app, GraphQL API, infrastructure, and npm dependencies**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: the app does not load the eval code
- **Backend Repositories**: the test data goes to the database only through repositories
- **Authentication & Authorization**: each case has its own user, and the agent can access only the data of this user
- **Test Strategy**: new unit tests are next to the code that they test
- **Code Quality Validation**: the full validation pipeline must pass

No violations.
