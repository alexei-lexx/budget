# Design

## Context

See proposal.md - Why for the problem, and `specs/ai-agent-trace/spec.md` for the required behavior.

- `LangChainAgent.invoke` in `backend/src/langchain/langchain-agent.ts` builds the trace from LangChain callbacks
  - `handleLLMEnd` adds TEXT and TOOL_CALL messages from each model message
  - `handleToolEnd` adds a TOOL_RESULT message through `extractAgentTraceToolResult` in `backend/src/langchain/utils.ts`
- The subagent tool `create_transaction_subagent` passes its run config to the inner agent, so the steps of the inner agent reach the same callbacks and appear in the parent trace
- Both agents use `createToolUserFacingErrorMiddleware` from `backend/src/langchain/tool-error-middleware.ts`; it catches each error from a tool call and returns a tool message with the text from `onError`
- LangChain checks the tool input before it starts the tool run, so invalid input throws `ToolInputParsingException` and no tool callback runs
- Inside `wrapToolCall`, the tool node wraps this exception in `ToolInvocationError`; the message of the wrapper contains the stack trace of the inner exception
- A thrown error calls `handleToolError` only; `handleToolEnd` does not run
- A tool that returns a `Failure` ends normally; LangChain serializes the result as `{"error":"<reason>","success":false}` and calls `handleToolEnd`
- The Bedrock and OpenAI adapters send only the content of a tool message to the model; they drop the `status` field
- `onError` returns the error message for user-facing errors, and `Tool '<name>' failed unexpectedly.` for all other errors, including invalid input
- The `calculate` tool in `backend/src/langchain/tools/math.ts` calls `evaluate` from mathjs, which throws for an invalid expression
- `AgentTracePanel.vue` shows a chip label, a chip color, a summary, and the content for each known message type, and an "unknown" label for other types

## Goals / Non-Goals

**Goals:**

- One TOOL_ERROR message for each failed tool call, also inside a subagent
- The text in each TOOL_ERROR message is the text that the model got
- No change to what the model gets for a returned failure or a thrown error

**Non-Goals:**

- No change to `toolExecutions`, which `CreateTransactionFromTextService` reads
- No change to `isUserFacingError` in `backend/src/utils/errors.ts`, which the MCP server and the GraphQL server also use
- No change to the LangSmith tracing

## Decisions

### Add `AgentTraceToolError` to the port and to the GraphQL union

The agent port in `backend/src/ports/agent-types.ts` gets a fourth member of `AgentTraceMessage`: `{ type: "TOOL_ERROR"; toolName: string; message: string }`.
The GraphQL schema gets `type AgentTraceToolError { toolName: String! message: String! }` as a member of the `AgentTraceMessage` union.
The `__resolveType` resolver in `backend/src/graphql/resolvers/index.ts` maps `TOOL_ERROR` to `AgentTraceToolError`.

- A union member keeps each message type with only its own fields, as the existing types do
- The field `message` is not `output`, because the content is an error message and not a tool output

Alternatives considered:

- An `isError` flag on `AgentTraceToolResult`: one type less, but a flag that the client must check on each tool result

### Send the error text from the error middleware as a custom callback event

After `onError` makes the text for the model, the middleware calls `dispatchCustomEvent` from `@langchain/core/callbacks/dispatch` with the payload `{ toolName, message }`.
The event name is a constant that the middleware module exports.
The callback handler in `LangChainAgent.invoke` gets `handleCustomEvent`, which adds a TOOL_ERROR message for that event name.

- This covers invalid input and thrown errors, because both go through the error middleware
- The middleware makes the text, so the trace gets the same text as the model
- The trace still comes from callbacks only, so the order of the messages and the subagent steps stay as they are
- LangChain keeps the run config in async local storage, so the custom event reaches the callbacks of the current run, and of the parent run for a subagent

Alternatives considered:

- `handleToolError`: it does not run for invalid input, and it would need a second copy of the rules that make the text
- Read the tool messages from the final `response.messages`: the subagent steps are not in it, and the order with the callback messages is lost
- Read the output of the LangGraph tools node in `handleChainEnd`: depends on internal node names and output shapes
- Put a collector in the agent context: adds a field that is not domain data to the validated context schema

### Find a returned failure in the tool result extraction

`extractAgentTraceToolResult` parses the tool output as JSON.
When the result is an object with `success: false` and a string `error`, it returns a TOOL_ERROR message with `error` as the message.
Otherwise it returns a TOOL_RESULT message, as now.

- The model still gets `{"error":"<reason>","success":false}`, which shows the failure in the content
- No tool changes

Alternatives considered:

- Change each returned failure into a tool message with `status: "error"` and the reason as the content: the adapters drop `status`, so the model would get the reason with no mark that the call failed

### Send the validation description to the model for invalid input

`onError` returns `error.toolError.message` when the error is a `ToolInvocationError` and its `toolError` is a `ToolInputParsingException`.
It does not return the message of the wrapper, because that message contains the stack trace.
This message starts with "Received tool input did not match expected schema" and then gives the zod error for each field.
The middleware does not log this error, as it does not log user-facing errors, because the model can correct it.

- The check stays in the middleware, because `ToolInvocationError` and `ToolInputParsingException` are LangChain types and `isUserFacingError` is shared with code that does not use LangChain

### Return a failure from `calculate` for an invalid expression

The `calculate` tool catches the error from `evaluate` and returns `Failure` with the mathjs error message, for example "Undefined symbol x".

- The model gets the reason and can correct the expression
- The error is a known failure, so the Result pattern applies

### Show the tool error in the panel

The GraphQL fragment `AgentTraceFields` in `frontend/src/graphql/fragments.ts` gets `... on AgentTraceToolError { toolName message }`.
`AgentTracePanel.vue` shows the label `agentTrace.labels.toolError`, the color `error`, the tool name as the summary, and the message as the content.
The locale files `en.json` and `de.json` get the new label.

## Risks / Trade-offs

- [The custom event does not reach the callbacks from the middleware, for example because the async local storage has no run config in `wrapToolCall`] → A `LangChainAgent` test runs a real agent with a fake model and a tool that fails; if the test fails, pass the config to `dispatchCustomEvent` explicitly
- [The custom event does not reach the parent callbacks from a subagent] → A test runs a tool that calls an inner agent with a failing tool, and checks that the parent trace has the TOOL_ERROR message
- [`dispatchCustomEvent` throws outside a run, so the existing middleware unit tests fail] → The middleware tests run `wrapToolCall` inside a run, or mock the dispatch
- [The failure detection depends on the JSON shape of `ts-result`] → A test for `extractAgentTraceToolResult` uses a real `Failure` value, so a change of the shape fails the test
- [A tool returns a success value that has `success: false` and a string `error`] → No tool does this now; the tool result tests cover the shapes that the tools return
- [An old frontend build in the PWA cache gets the new union member] → The panel shows the "unknown" label for it until the app updates
- [The model gets more text for invalid input than before] → The zod text is short, and it lets the model correct the call

## Migration Plan

- Deploy the backend and the frontend together with `deploy.sh`, as usual
- No data migration
- To roll back, deploy the previous version

## Constitution Compliance

- **Schema-Driven Development**: the backend schema gets `AgentTraceToolError` first, then the frontend copy, the fragment, and the code generation in both packages
- **Backend Hexagonal Architecture**: the port defines the vendor-neutral TOOL_ERROR type; the LangChain adapter captures the errors; the resolver only maps the type; the services do not change
- **Vendor Independence**: the LangChain callback, the custom event, `ToolInvocationError`, and `ToolInputParsingException` stay in `backend/src/langchain`
- **Result Pattern**: `calculate` returns a `Failure` for an invalid expression; the other tools keep their Result values
- **Backend GraphQL API**: the new type uses domain terms and has only the fields that the user sees
- **Test Strategy**: co-located tests cover the utility, the middleware, the agent adapter, and the `calculate` tool; the frontend is checked manually
- **Violations**: none
