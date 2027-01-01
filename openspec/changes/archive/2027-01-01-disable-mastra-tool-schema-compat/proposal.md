# Proposal

## Why

Mastra 1.91 changes the tool schemas before it sends them to an OpenAI model: each optional field becomes required, and can be `null`.
OpenAI needs this only in strict mode, which the agents do not use.

The change has these effects:

- The model must send a value for each field, so it can invent a value for a field that it should leave out
- Mastra removes `null` from an optional field, so a tool cannot use `null` to clear a value
- The evals see `categoryId: null` instead of no `categoryId` when no category fits

The LangChain agents do not have this problem, so the comparison of the agents also needs this fix first.

## What Changes

- Set the Mastra option `toolSchemaCompat: false` in the create-transaction agent and the assistant agent, so OpenAI models get the tool schemas as written

**The change succeeds when:**

- `gpt-6-luna` and `gpt-oss-120b` accept the tool schemas
- When no category fits, both models leave out `categoryId`, and the transaction is saved without a category
- When the user only renames an account, both models leave out the currency

If one of these checks fails, the work stops, and the solution needs a new decision.

**Out of scope:**

- Changes to the tool schemas
- The update to Mastra 1.92, which fixes the problem but is not released yet
- The LangChain agents and the MCP server

## Migration Plan

This section gives the context of this change.
It replaces the plan in `add-mastra-create-transaction-subagent`.
The create-transaction agent now goes into the app before the assistant agent, because it needs no chat memory and is the smaller risk.

**Done:**

1. **Mastra setup** (`set-up-mastra`, #870): add Mastra and Mastra Studio, and use `get_accounts` in Mastra Studio and in the LangChain agents
2. **Create-transaction tools** (`migrate-create-transaction-tools-to-mastra`, #871): move the other five tools of the create-transaction agent
3. **Create-transaction agent** (`add-mastra-create-transaction-agent`, #872): add the agent to Mastra, and run it only in Mastra Studio with local traces
4. **Assistant tools** (`migrate-assistant-tools-to-mastra`, #874): move the six tools that only the assistant agent uses
5. **Assistant agent with memory** (`add-mastra-assistant-agent-with-memory`, #875): add the assistant agent without its subagent, and keep its memory in DynamoDB
6. **Create-transaction subagent** (`add-mastra-create-transaction-subagent`, #881): connect the create-transaction agent to the assistant agent, and run both only in Mastra Studio
7. **Eval spike** (`spike-mastra-evals`, #884): run 3 eval cases of the create-transaction agent in Mastra Studio

**This change:**

8. **Tool schemas as written** (`disable-mastra-tool-schema-compat`): send the tool schemas to OpenAI models without the changes of Mastra

**Future:**

Each step gets its own proposal, and the order can change.

9. **Create-transaction evals**: move the other 37 eval cases of the create-transaction agent
   - A case needs past transactions and the voice input flag, which the eval workflow does not accept yet
   - A dataset stores JSON, and JSON drops `undefined`, so each `undefined` of a LangChain case needs a marker in the Mastra case
   - The existing LangChain evals stay as the baseline for the comparison
10. **Create-transaction comparison**: run the evals of the LangChain agent and the Mastra agent several times with the same model, and report the result
    - One run is not enough, because 5 of 156 runs failed in the LangChain baseline of 2026-11-06
    - The LangChain agent needs a new baseline, because the old one has 39 cases and uses an older commit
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
The app does not use the Mastra agents yet, so its behavior does not change, and the change sets `skip_specs: true`.

## Impact

- **Backend code**: the two agents in `backend/src/mastra/agents/`
- **Mastra Studio**: both agents and the eval workflow send different tool schemas
- **Other model providers**: Mastra also stops its changes for Claude, Gemini, DeepSeek, and Llama models, so a switch to one of them needs a new check
- **App, GraphQL API, infrastructure, and npm dependencies**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: the change is only in the Mastra agents, which are outbound adapters
- **Vendor Independence**: the tool schemas no longer depend on the model provider
- **Test Strategy**: the change needs no new unit test, because it only sets an option of Mastra
- **Code Quality Validation**: the full validation pipeline must pass

No violations.
