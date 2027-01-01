# Proposal

## Why

The next step of the move from LangChain to Mastra gives users the first Mastra agent.
Before that, the project must know whether the create-transaction agent works as well with Mastra as with LangChain.
Each agent has the same 40 eval cases, but the Mastra agent ran them only once, and the last LangChain baseline uses older code and 39 cases.

## What Changes

- Run the 40 cases 4 times with the LangChain agent, and then 4 times with the Mastra agent
- Compare the eval scores of the two agents
- Check by hand each transaction that the two agents created, because the evals check the tool call and not the saved transaction
- Write the result to `evidence.md` in the folder of this change

**How to read the result:**

- A small difference of the scores in either direction is acceptable, because the model does not give the correct answer each time
- A real failure that Mastra causes is not acceptable, such as a lost, duplicate, or wrongly rejected transaction
- A mistake of the model is reported, but it does not block the next step

**The change succeeds when:**

- Each case has 4 results for each agent
- Each created transaction is checked
- Each failed eval and each invalid transaction has a cause
- `evidence.md` says whether the next step can start

**Out of scope:**

- Changes to the agents, their prompts, their tools, and the evals
- Fixes for problems that the comparison finds
- A comparison of cost and speed, because only the LangChain evals isolate the prompt cache of the model provider
- The assistant agent

## Roadmap

This section gives the context of this change.
It replaces the migration plan in `copy-create-transaction-evals-to-mastra`.

**Done:**

1. **Mastra setup** (`set-up-mastra`, #870): add Mastra and Mastra Studio, and use `get_accounts` in Mastra Studio and in the LangChain agents
2. **Create-transaction tools** (`migrate-create-transaction-tools-to-mastra`, #871): move the other five tools of the create-transaction agent
3. **Create-transaction agent** (`add-mastra-create-transaction-agent`, #872): add the agent to Mastra, and run it only in Mastra Studio with local traces
4. **Assistant tools** (`migrate-assistant-tools-to-mastra`, #874): move the six tools that only the assistant agent uses
5. **Assistant agent with memory** (`add-mastra-assistant-agent-with-memory`, #875): add the assistant agent without its subagent, and keep its memory in DynamoDB
6. **Create-transaction subagent** (`add-mastra-create-transaction-subagent`, #881): connect the create-transaction agent to the assistant agent, and run both only in Mastra Studio
7. **Eval spike** (`spike-mastra-evals`, #884): run 3 eval cases of the create-transaction agent in Mastra Studio
8. **Tool schemas as written** (`disable-mastra-tool-schema-compat`, #887): send the tool schemas to OpenAI models without the changes of Mastra
9. **Create-transaction evals** (`copy-create-transaction-evals-to-mastra`, #888): copy the other 37 eval cases of the create-transaction agent

**This change:**

10. **Create-transaction comparison** (`compare-create-transaction-agents`): run the evals of the LangChain agent and the Mastra agent 4 times with the same model, check the created transactions, and report the result

**Future:**

Each step gets its own proposal, and the order can change.

11. **Create-transaction agent in the app**: implement the agent port with Mastra, add LangSmith tracing, and connect the service that creates a transaction from text
    - This step starts only when step 10 finds no real failure that Mastra causes, or after a fix
    - After this step, only the text field on the Transactions page uses a Mastra agent
    - The Assistant page and Telegram use the LangChain assistant with its LangChain subagent until step 13
    - Mastra returns a blocked second call of `create_transaction` as a failure, so the service must not report a failure when the first call saved the transaction
    - The text of a Mastra result joins the text of all steps, so the answer must come from the last step
    - The Mastra agent can call read tools after it saves the transaction, so the service needs the tool results of all steps, not only of the last step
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

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
The change only measures the agents, so the behavior of the app stays the same, and the change sets `skip_specs: true`.

## Impact

- **Project files**: only the folder of this change
- **Cost**: 320 runs of an agent with a real model, and 24 calls of the judge model
- **Test database**: the LangChain evals clear its application tables before each case
- **Development database**: the Mastra experiments leave 160 fake users with their data
- **Code, app, GraphQL API, infrastructure, and npm dependencies**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: no code changes
- **Authentication & Authorization**: the eval data belongs to fake users, and each agent can access only the data of the current user
- **Code Quality Validation**: no code changes, so only the format of the documents needs a check

No violations.
