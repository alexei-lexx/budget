# Proposal

## Why

The agent trace does not show tool errors correctly.
When the tool input is invalid or the tool throws an error, the trace shows the tool call but no outcome.
When the tool returns a failure, the trace shows the failure as a successful result.
Also, the agent gets only a generic message for invalid input, so it cannot correct the tool call.

## What Changes

- Add a tool error message type to the agent trace, next to the text, tool call, and tool result types
- Add a tool error to the trace for each of the three error cases: invalid input, returned failure, and thrown error
- Show in each tool error the same message that the agent receives
- Send the agent a description of the validation errors when the tool input is invalid, instead of the generic message
- Keep the generic message for unexpected errors, so internal details do not reach the agent or the user
- Return a failure from the `calculate` tool when the expression is invalid, so the agent gets the reason and can correct the expression
- Show tool errors in the trace panel with their own label and color, in English and German
- Add the type `AgentTraceToolError` to the `AgentTraceMessage` GraphQL union

## Capabilities

### New Capabilities

None

### Modified Capabilities

- `ai-agent-trace`: the trace has a tool error message type, the agent and the trace get the same message for each error case, and the panel shows tool errors with their own style

## Impact

- GraphQL schema: new type `AgentTraceToolError` with the fields `toolName` and `message` in the `AgentTraceMessage` union, in `backend/src/graphql/schema.graphql` and its copy in `frontend/src/schema.graphql`; the change adds a union member only
- Backend:
  - `backend/src/ports/agent-types.ts`
  - `backend/src/langchain/langchain-agent.ts`
  - `backend/src/langchain/utils.ts`
  - `backend/src/langchain/tool-error-middleware.ts`
  - `backend/src/langchain/tools/math.ts`
  - `backend/src/graphql/resolvers/index.ts`
  - the tests of each of these files
- Frontend:
  - `frontend/src/graphql/fragments.ts`
  - `frontend/src/components/AgentTracePanel.vue`
  - `frontend/src/locales/en.json`
  - `frontend/src/locales/de.json`
- Agent behavior: for invalid tool input, the agent gets a description of the validation errors instead of the generic message; for an invalid `calculate` expression, the agent gets a failure with the reason instead of the generic message
- No data migration

## Constitution Compliance

- **Schema-Driven Development**: the backend schema changes first, then the frontend copy, the GraphQL fragment, and the code generation in both packages
- **Backend Hexagonal Architecture**: the trace message type stays in the agent port; the LangChain adapter captures the errors; the resolver only maps the type to the GraphQL union member
- **Result Pattern**: the `calculate` tool returns a failure for an invalid expression instead of a thrown error
- **Backend GraphQL API**: the new type uses domain terms and exposes only the tool name and the message that the user sees
- **Violations**: none
