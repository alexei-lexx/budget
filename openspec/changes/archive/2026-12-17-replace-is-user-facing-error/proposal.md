# Proposal

## Why

The 3 inbound adapters (GraphQL, MCP, LangChain tools) each have one error handler.
The handler gets the errors that a resolver or a tool throws.
It shows the message of a "safe" error to the caller.
It writes all other errors to the log and shows a generic message.

To find the safe errors, the 3 handlers call `isUserFacingError` from `backend/src/services/user-facing-error.ts`.
This function causes 2 problems.

**1. The adapters import from the service layer.**
The constitution says that inbound adapters call only services, and that callers depend on ports, not on the classes that implement them.
`services/` holds the classes that implement the service ports.
`isUserFacingError` is not a service, and no service calls it.
But the 3 adapters import it from `services/`.

**2. The handlers show the messages of internal errors.**
`isUserFacingError` returns `true` for 4 error classes:

- `InvalidIdError`, `InvalidDateStringError`, and `InvalidDateTimeStringError`
  - The adapters throw them when the caller sends a bad ID, date, or date-time
  - Their messages tell the caller what to correct
- `ModelError`
  - A domain entity throws it when an invariant breaks

The services catch each `ModelError` that user input can cause and return it as a Result failure.
Thus a thrown `ModelError` that gets to a handler comes from a bug or from corrupted stored data, not from user input.
Today the handlers show the message of such an error to the caller, and GraphQL marks it with the `BAD_REQUEST` code.

## What Changes

- Add the function `isBadInputError` in `backend/src/utils/is-bad-input-error.ts`
  - It returns `true` for `InvalidIdError`, `InvalidDateStringError`, and `InvalidDateTimeStringError`
  - It returns `false` for all other errors, `ModelError` included
- Use `isBadInputError` in place of `isUserFacingError` in the 3 error handlers
- Treat a thrown `ModelError` as an unexpected error in the 3 handlers
  - The handler writes it to the log and shows a generic message
  - GraphQL marks it with the `INTERNAL_SERVER_ERROR` code, not `BAD_REQUEST`
- Remove `backend/src/services/user-facing-error.ts` and its test

Out of scope:

- Changes to the 3 error classes in `backend/src/types/`
- `backend/src/services/date-range-policy.ts`, which the MCP and LangChain adapters also import from `services/`

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
Callers get the same messages as before for a bad ID, date, or date-time.
Only internal errors change: they get a generic message.
The `ai-agent-trace` spec already requires a generic message for an unexpected tool error.
The change sets `skip_specs: true`.

## Impact

- **Backend utils**: new `is-bad-input-error.ts` and its test
- **Backend services**: `user-facing-error.ts` and its test are removed
- **Backend adapters**: `graphql/server.ts`, `mcp/server.ts`, `langchain/tool-error-middleware.ts`, and their tests
- **GraphQL API**: a thrown `ModelError` gets `INTERNAL_SERVER_ERROR` and the message "Internal server error", in place of `BAD_REQUEST` and the error message
- **MCP API**: a thrown `ModelError` gets the message "Failed to run <tool name>"
- **AI agents**: a thrown `ModelError` gets the message "Tool '<tool name>' failed unexpectedly."
- **Frontend**: no change
- **Production data**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The adapters stop importing `services/user-facing-error.ts`. The imports of `services/date-range-policy.ts` stay, out of scope
- **Backend Port Interfaces**: complies. The adapters import the new function from `utils/`, not from a service implementation
- **Result Pattern**: complies. The services return domain failures as Results, and the adapters treat a thrown `ModelError` as unexpected
- **Test Strategy**: complies. The new function has a co-located test
- No violations
