# Design

## Context

See `proposal.md` for the motivation and the scope.
See the designs of `set-up-mastra` and `migrate-create-transaction-tools-to-mastra` in the OpenSpec archive for the Mastra instance and the tools.

A test with a fake model showed how the installed Mastra version (`@mastra/core` 1.91.0) behaves:

- A run stops after 5 steps by default, and one step is one model call with its tool calls
- The model gets the message of a thrown tool error, including internal details
- Mastra has no option that limits the calls of one tool
- Tool hooks can block a call and can replace a thrown error
- The `tools` option of an agent can be a function, which gives each run its own tools

Other constraints:

- `mastra dev` empties the `.mastra` folder at each start, and it runs the server in `src/mastra/public`
- The model picker of Mastra Studio replaces the model object of the agent, so it also removes all settings that are in this object

## Goals / Non-Goals

**Goals:**

- Give the Mastra agent the same prompt, tools, settings, and safety rules as the LangChain agent, except that it can retry a failed creation
- Keep the safety rules and the OpenAI privacy setting when a developer changes the model in Mastra Studio
- Keep Mastra agent code out of the Lambda bundles
- Need no change in the new files when LangChain is removed

**Non-Goals:**

- Bedrock models in the model picker of Mastra Studio
- An implementation of the agent port
- New names for the `LANGCHAIN_*` settings

## Decisions

### 1. Structure

```text
src/
  dependencies/
    ai-defaults.ts                   default model settings, moved from ai.ts
    ai.ts                            imports the defaults
    mastra.ts                        creates the model, the agent, and the trace storage
  mastra/
    agents/
      create-transaction-agent.ts    Mastra agent
      create-transaction-prompt.ts   system prompt, without Mastra imports
      limit-tool-calls.ts            limits how many times a run can call a tool
  langchain/
    agents/
      create-transaction-agent.ts    uses the shared prompt
```

`src/mastra/agents` gets the Sheriff tag `type:outbound-adapter:agent`, the same tag as the LangChain agents.
The tag lets the agent create its tools and lets the LangChain agent import the prompt.

### 2. Both agents use one prompt function

`createSystemPrompt({ today, isVoiceInput })` returns the full prompt text.
The text does not change.

- **Mastra agent**: calls the function in `instructions`, with values from the request context
- **LangChain agent**: calls the function in its prompt middleware

Both agents put `testOnlyPromptCacheIsolationPrefix` before the prompt when it is set.
The LangChain agent has this option today for the evals, and the Mastra agent gets the same option.

The prompt has its own file without Mastra imports.
The LangChain agent is in the Lambda bundles, so an import from the file of the Mastra agent adds the Mastra agent code to these bundles.

Alternatives:

- **Copy the prompt**: rejected, because the two texts can become different, and a comparison of the agents is then not fair
- **Keep the prompt in the LangChain folder**: rejected, because the Mastra agent must not depend on code that the project will delete

### 3. The AI SDK connects the agent to Bedrock and OpenAI

`mastra.ts` creates the model with `createProviderRegistry({ bedrock, openai })`.
The registry splits the model ID at the first `:`, so the current values of `LANGCHAIN_MODEL_ID` work without changes.
The evals already use the same function for the judge model.

`@ai-sdk/openai` is a new dependency.
`@ai-sdk/amazon-bedrock` and `ai` move from the development dependencies to the dependencies, because the composition root now imports them.

Alternatives:

- **Mastra model router**: rejected, because it has no Bedrock provider
- **Custom gateway for the router**: rejected, because it adds code only to show Bedrock models in the model picker

### 4. The settings belong to the agent, not to the model

`defaultOptions` of the agent contains all settings, so they stay when the model picker replaces the model.

| Setting                 | Mastra option                             | Bedrock | OpenAI |
| ----------------------- | ----------------------------------------- | ------- | ------ |
| `LANGCHAIN_MAX_TOKENS`  | `modelSettings.maxOutputTokens`           | yes     | yes    |
| `LANGCHAIN_TIMEOUT`     | `modelSettings.timeout.stepMs`            | yes     | yes    |
| `LANGCHAIN_TEMPERATURE` | `modelSettings.temperature`               | yes     | no     |
| No storage at OpenAI    | `providerOptions.openai.store: false`     | ignored | yes    |
| Readable reasoning      | `providerOptions.openai.reasoningSummary` | ignored | yes    |

- **`store: false`**: the AI SDK stores requests at OpenAI by default, so this option must always be present
- **Reasoning messages**: OpenAI returns no readable reasoning by default, so the agent always sets `reasoningSummary` to `auto`; this value selects the most detailed summary that the model supports, and the LangChain agent uses it today
- **Reasoning between steps**: with `store: false`, the AI SDK requests encrypted reasoning from a reasoning model, and Mastra sends it back in the next step, so it needs no option
- **Temperature**: the agent gets it only when `LANGCHAIN_MODEL_ID` is a Bedrock model; if a developer then selects an OpenAI reasoning model in the picker, the AI SDK removes the temperature

The default values move from `ai.ts` to `ai-defaults.ts`, so both agents use the same defaults and Mastra Studio does not load LangChain.

Alternatives:

- **`reasoningSummary: "detailed"`**: rejected, because a developer can select a model that does not support this value

### 5. A run has at most 20 steps by default

The longest path in the prompt needs about 10 model calls: accounts, categories, three searches for recurring transactions, two searches for the account, one sum, the creation, and the answer.
The Mastra default of 5 steps stops such a run before it creates the transaction.
The agent sets `maxSteps` to 20 in `defaultOptions`, which gives some reserve and still stops an endless loop.
A caller can set another value for one run.

### 6. The agent limits tool calls and hides internal errors

**Call limit**: a call limit is the maximum number of times the model can call a tool in one run.
Without a limit, the model can call `create_transaction` twice, and each call can save a transaction.
To prevent duplicates, the agent wraps the tool with `limitToolCalls(tool, limit)`, which works for any tool.
When the limit is reached, the wrapper does not run the tool and returns `{ error, success: false }`, the format of a service failure.
The error text is the same as today: `Tool call limit exceeded. Do not call '<name>' again.`

```ts
tools: () => ({
  ...otherTools,
  [CREATE_TRANSACTION_TOOL_NAME]: limitToolCalls(createTransactionTool, 1),
}),
```

`tools` is a function, so each run gets a new wrapper and starts to count from zero.

A failed call does not count if it is certain that nothing was saved, so the model can try again:

| Result of the call               | Counts | Reason                                        |
| -------------------------------- | ------ | --------------------------------------------- |
| Success                          | yes    | The transaction is saved                      |
| Thrown error                     | yes    | The transaction may be saved                  |
| Output does not match the schema | yes    | The transaction is already saved              |
| Tool returns `success: false`    | no     | Nothing is saved                              |
| Input does not match the schema  | no     | Mastra rejects the input before the tool runs |

If the model makes two calls at the same time, only the first one runs, because the wrapper counts a call before it starts.

**Internal errors**: the `afterToolCall` hook of the agent handles each thrown error.
The model gets a generic message, and the log and the trace keep the original error.

| Error                                  | The model gets                                         | Log |
| -------------------------------------- | ------------------------------------------------------ | --- |
| Bad input error, such as an invalid ID | the message of the error                               | no  |
| All other errors                       | `Tool '<name>' failed unexpectedly.`                   | yes |
| Invalid tool input                     | the validation errors, which Mastra returns            | no  |
| Service failure                        | `{ error, success: false }`, which the tool returns    | no  |
| Blocked call                           | `{ error, success: false }`, which the wrapper returns | no  |

Mastra wraps a thrown error in a `MastraError`, so the hook checks the `cause` of the error with `isBadInputError`.
To replace a message, the hook throws a new error.

Alternatives:

- **Limit calls with tool hooks**: rejected, because a hook gets the same error for invalid input and invalid output, so it must check the input a second time
- **Throw an error for a blocked call**: rejected, because a blocked call is an expected result, and the hook replaces the message of a thrown error with the generic message
- **Counter in the request context**: rejected, because two runs can share one request context
- **Remove the tool with `activeTools` after the first call**: rejected, because it does not block a second call in the same step
- **Hide internal errors with a `try`/`catch` in each tool**: rejected, because a developer can forget it in a new tool, and the model then gets the internal error; one hook covers all tools
- **Count every call, as the LangChain agent does**: rejected, because this blocks the retry that the prompt asks for
- **Stop the run with `stopWhen` after the creation**: rejected, because Mastra checks it only after a step, so two parallel calls create two transactions, and the run ends without an answer
- **Limit only for `create_transaction`**: rejected, because other tools and agents can need a limit

### 7. The agent checks its request context

`requestContextSchema` of the agent requires `userId`, `today`, and `isVoiceInput`, the same fields as `AgentContext`.
A run with an invalid context fails before the first model call.
Without this check, the model gets the validation error of a tool, which contains the request context.

Alternatives:

- **Optional `isVoiceInput`**: rejected, because Mastra does not apply schema defaults, so the agent needs its own rule for a missing value

### 8. Mastra Studio stores traces in a local libSQL file

`mastra.ts` configures `LibSQLStore` and `Observability` with one exporter, `MastraStorageExporter`.
The file is `backend/.mastra-db/libsql.db`.

- **Path**: the `mastra:dev` script sets `MASTRA_STORAGE_URL` to an absolute path, because a relative path creates the file in `src/mastra/public`
- **Folder**: the `premastra:dev` script creates `.mastra-db`, because libSQL fails if the folder does not exist
- **Git**: `.gitignore` gets `.mastra-db`, which also contains two helper files of libSQL
- **Worktrees**: each worktree has its own file, because the path starts at its `backend` folder
- **Mastra platform**: the config does not contain `MastraPlatformExporter`, so no trace leaves the machine
- **Errors**: a trace contains the original error of a tool, not the generic message, which helps the developer

Alternatives:

- **File in `.mastra`**: rejected, because `mastra dev` deletes it at each start
- **In-memory storage**: rejected, because each code change restarts the server and deletes the traces
- **DuckDB**: rejected, although it supports metrics, because it stores only observability data; with DynamoDB for the memory of the assistant agent, datasets and experiments then need a third storage
- **DynamoDB Local**: rejected, because it mixes developer traces with the data of the app

### 9. The Mastra instance registers the agent instead of the tools

The first Mastra design planned this step.
Mastra Studio still shows the tools, because they belong to the agent.
The registration key and the ID of the agent are `create-transaction-agent`, the current name in LangSmith.

### 10. Tests use a fake model, and a manual check uses real models

**Unit tests** use `MockLanguageModelV4` from `ai/test`.
They check only the code of this project, not the behavior of Mastra.

Cases of the agent, migrated from the LangChain agent test:

- The service gets the user ID from the request context and the input from the model
- The system prompt is the result of `createSystemPrompt`, with `isVoiceInput` true and false
- The system prompt starts with `testOnlyPromptCacheIsolationPrefix` when it is set
- Two `create_transaction` calls in one step create one transaction
- The model gets the message of a service failure
- The model gets only the generic message for an internal error
- The log gets the original internal error

New cases of the agent:

- The model gets the message of a bad input error
- A second run of the same agent can create a transaction

LangChain cases without a Mastra case:

- **Agent name**: the test would only repeat a constant
- **Successful tool result**: the tool test checks the result, and Mastra sends it to the model

Cases of `limitToolCalls`:

- Each row of the result table in decision 6, and two parallel calls
- A limit above 1, two tools with different limits, and a tool that does not return `success`
- Invalid input does not use up the limit; this case runs the tool through a small agent, because Mastra checks the input before it calls the wrapper

The LangChain agent tests keep their assertions, and only the import of the voice prompt changes.

**Manual check** in Mastra Studio, with one Bedrock model and one OpenAI model:

| Message                                               | Expected result                                       |
| ----------------------------------------------------- | ----------------------------------------------------- |
| Simple expense, such as "coffee 4.5 euro"             | One transaction with the correct account and category |
| Amount breakdown, such as "apples 10, pears 5 euro"   | One transaction with the sum                          |
| Voice input "coffee 12 5" with `isVoiceInput: true`   | Amount 12.05                                          |
| No amount, for an expense that repeats in the history | Amount of the earlier transactions                    |
| Two separate purchases in one message                 | At most one transaction                               |

More checks:

- The trace shows the model calls, the tool calls, and their results
- The chat and the trace show the reasoning messages, for the Bedrock model and for the OpenAI model
- After a change from Bedrock to OpenAI in the model picker, the trace shows `store: false`, and "reset" returns to the Bedrock model

### 11. The documentation describes the new parts

- **Constitution**: add Mastra Agents (`src/mastra/agents`) to the outbound adapters
- **Backend README**: the request context is set for the agent, and it also contains `isVoiceInput`

## Risks / Trade-offs

- [A Mastra update changes how `tools` functions work, and the agent creates two transactions] → The unit tests check two calls in one step and a second run
- [No unit test checks the model settings, the step limit, or the request context check] → Accepted; these tests would check Mastra or repeat the configuration, and the manual check confirms `store: false` in the trace
- [Mastra Studio sends its own settings and replaces the defaults of the agent] → Mastra merges both, and the manual check confirms it in the trace
- [The output of `create_transaction` does not match its schema after the transaction is saved, and the model gets a validation error] → The call limit blocks a second creation; the earlier tools change describes the measures against a wrong schema
- [One of two parallel calls fails, and the other call is already blocked with the text "Do not call again", so the model may not retry] → Accepted; the agent reports the error, and a duplicate is not possible
- [Service failures and invalid input do not use up the call limit, so the model can repeat them] → The prompt permits one retry, and the run stops after 20 steps
- [The LangChain agent still blocks the retry that the prompt asks for] → This is the current behavior in production; this change does not fix it
- [OpenAI can require organization verification before it returns reasoning summaries] → The manual check shows if summaries are missing; the developer then verifies the organization in the OpenAI settings
- [A developer selects a provider other than OpenAI in the model picker] → Accepted; the call fails without an API key for that provider
- [Traces contain financial data] → They stay in a local file that Git ignores
- [The trace file grows without a limit] → Accepted; the developer can delete it at any time
- [The new packages make the install larger] → Accepted; the Lambda bundles do not include them

## Migration Plan

- Deploy the backend in the usual way; the change needs no data migration and no new production configuration
- To roll back, revert the change and deploy again

## Constitution Compliance

- **Vendor Independence**: complies; the AI SDK supports many model providers, and the traces need no cloud service
- **Configuration**: complies; all settings come from environment variables
- **Backend Hexagonal Architecture**: complies; the agent is an outbound adapter that creates its tools and gets the services from the composition root, and Sheriff checks the new folder; the agent does not implement the agent port, because no service calls it yet
- **Authentication & Authorization**: complies; the user ID comes only from the request context, and the model cannot see or set it
- **Result Pattern**: not affected; the services and tools do not change
- **Test Strategy**: complies; each new test file is next to its source file
- **Code Quality Validation**: complies; the full validation pipeline runs before completion
- No violations
