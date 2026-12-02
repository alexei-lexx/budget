# Tasks

## 1. GraphQL Schema and Agent Port

- [x] 1.1 In `backend/src/graphql/schema.graphql`, add `type AgentTraceToolError { toolName: String! message: String! }` with doc comments in the style of `AgentTraceToolResult`, and add it to the `AgentTraceMessage` union; run `npm run codegen` in `backend/` and verify that it succeeds
- [x] 1.2 In `backend/src/ports/agent-types.ts`, add `AgentTraceToolError` with `type: "TOOL_ERROR"`, `toolName`, and `message`, and add it to `AgentTraceMessage`; in `backend/src/graphql/resolvers/index.ts`, map `TOOL_ERROR` to `"AgentTraceToolError"` in `__resolveType`; verify with `npm run typecheck` in `backend/`

## 2. Returned Failure in the Trace

- [x] 2.1 In `backend/src/langchain/utils.test.ts`, add tests for `extractAgentTraceToolResult`: a `ToolMessage` with the JSON of a real `Failure("startDate must not be after endDate")` gives a TOOL_ERROR message with that reason as `message`; the JSON of a real `Success` gives a TOOL_RESULT message with pretty-printed JSON; plain text, as the subagent returns, gives a TOOL_RESULT message with the same text; verify with `npm test -- src/langchain/utils.test.ts` in `backend/` that the failure test fails
- [x] 2.2 In `backend/src/langchain/utils.ts`, make `extractAgentTraceToolResult` return a TOOL_ERROR message when the parsed output is an object with `success: false` and a string `error`; verify that the tests from 2.1 pass

## 3. Tool Error Text and Event in the Error Middleware

- [x] 3.1 In `backend/src/langchain/tool-error-middleware.test.ts`, mock `dispatchCustomEvent` from `@langchain/core/callbacks/dispatch`; add the test "returns validation message when tool input is invalid" that throws a `ToolInvocationError` that wraps a `ToolInputParsingException`, as the tool node does, and expects the message of the inner exception as the tool message content and no `logger.error` call; add tests that expect a `dispatchCustomEvent` call with the exported event name and `{ toolName, message }` for a user-facing error, an unexpected error, and invalid input, and no call when the tool succeeds; verify with `npm test -- src/langchain/tool-error-middleware.test.ts` in `backend/` that the new tests fail and the existing tests pass
- [x] 3.2 In `backend/src/langchain/tool-error-middleware.ts`, export the event name constant; make `onError` return the message of the inner `ToolInputParsingException` without a log for a `ToolInvocationError` that wraps it; dispatch the event with the tool name and the text for the model before `onError` returns it; verify that the tests from 3.1 pass

## 4. Tool Errors in the Agent Trace

- [x] 4.1 In `backend/src/langchain/langchain-agent.test.ts`, add the test "builds agentTrace TOOL_ERROR entry from tool error event" that calls `handleCustomEvent` with the event name from 3.2, and the test "ignores other custom events"; add tests that run a real agent from `createAgent` with `fakeModel`, a test tool, and `createToolUserFacingErrorMiddleware`, and expect a TOOL_CALL message followed by a TOOL_ERROR message and no TOOL_RESULT message for invalid input, the generic message for an unexpected error, and the TOOL_ERROR message of an inner agent that a tool of the outer agent calls with its run config; verify with `npm test -- src/langchain/langchain-agent.test.ts` in `backend/` that the new tests fail
- [x] 4.2 In `backend/src/langchain/langchain-agent.ts`, add `handleCustomEvent` to the callback handler, which adds a TOOL_ERROR message for the event name from 3.2; verify that the tests from 4.1 pass, or apply the fallback in design.md - Risks if the real-agent tests do not get the event

## 5. Invalid Calculation

- [x] 5.1 In `backend/src/langchain/tools/math.test.ts`, add the test "returns failure with the reason for an invalid expression" that calls `calculateTool` with `x + 1` and expects a `Failure` with the mathjs message "Undefined symbol x"; verify with `npm test -- src/langchain/tools/math.test.ts` in `backend/` that the test fails
- [x] 5.2 In `backend/src/langchain/tools/math.ts`, catch the error from `evaluate` in `calculateTool` and return `Failure` with its message; verify that the test from 5.1 passes

## 6. Frontend Tool Error

- [x] 6.1 In `frontend/src/graphql/fragments.ts`, add `... on AgentTraceToolError { toolName message }` to `AgentTraceFields`; run `npm run codegen` in `frontend/`, which also copies the backend schema to `frontend/src/schema.graphql`, and verify that it succeeds and that the copy has `AgentTraceToolError`
- [x] 6.2 Add `agentTrace.labels.toolError` with "TOOL ERROR" to `frontend/src/locales/en.json` and with "TOOL-FEHLER" to `frontend/src/locales/de.json`; verify with `npm run typecheck` in `frontend/`
- [x] 6.3 In `frontend/src/components/AgentTracePanel.vue`, give `AgentTraceToolError` the label `agentTrace.labels.toolError`, the color `error`, the tool name as the summary, and the message as the content; verify with `npm run typecheck` in `frontend/`

## 7. Validation

- [x] 7.1 Run `npm test`, `npm run typecheck`, and `npm run format` in `backend/`, and verify that all pass with no ESLint issues
- [x] 7.2 Run `npm test`, `npm run typecheck`, and `npm run format` in `frontend/`, and verify that all pass with no ESLint issues
- [x] 7.3 In the running app, verify the panel scenarios for a failed tool call: the TOOL_ERROR entry has the error label and the error color, it shows the tool name as the summary and the error message when expanded, and the German locale shows "TOOL-FEHLER"

## Constitution Compliance

- **Schema-Driven Development**: group 1 changes the backend schema and runs the backend code generation before any code change; group 6 runs the frontend code generation after the fragment change
- **Backend Hexagonal Architecture**: the port gets the vendor-neutral TOOL_ERROR type; the LangChain adapter captures the errors; the resolver only maps the type
- **Vendor Independence**: the custom event, `ToolInvocationError`, and `ToolInputParsingException` stay in `backend/src/langchain`
- **Result Pattern**: group 5 makes `calculate` return a `Failure` for an invalid expression
- **Test Strategy**: the tests are co-located with their source files and are written before the implementation in each group; the resolver has no test, because the constitution asks for resolver tests only on request; the frontend is checked in the running app in 7.3
- **Frontend Code Discipline**: the panel uses the Vuetify theme color `error`, with no custom CSS
- **Code Quality Validation**: group 7 runs the full suites, typecheck, and format in each package after the changed test files pass
- **Violations**: none
