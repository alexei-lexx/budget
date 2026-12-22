# Proposal

## Why

`utils/dynamodb-client.ts` creates a new DynamoDB client on each call.
The composition root, the scripts, and the tests each wrap their own client, so 1 process can hold many clients with the same configuration.
The client configuration reads environment variables, so it belongs in `src/dependencies/` with the other wiring.
The configuration uses `|| ""` for a missing environment variable, so a missing variable gives an empty value and no clear error.

## What Changes

- Add `dependencies/db.ts` with 2 singletons: `resolveDynClient` for the low-level client and `resolveDynDocumentClient` for the document client
- Move the client configuration from `utils/dynamodb-client.ts` to `dependencies/db.ts`, and read its environment variables with `requireEnv`
- Remove `utils/dynamodb-client.ts`
- `dependencies/repositories.ts` gets the document client from `dependencies/db.ts` instead of its own private singleton
- The scripts `create-tables`, `drop-tables`, and `migrate` use `resolveDynClient`
- The seed script, the `*.db.test.ts` files, and the 2 agent eval tests use `resolveDynDocumentClient`

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
The change does not change behavior when the environment variables are set, so the change sets `skip_specs: true`.

## Impact

- **Backend dependencies**: new `dependencies/db.ts`; `dependencies/repositories.ts`
- **Backend utils**: `utils/dynamodb-client.ts` (removed)
- **Backend scripts**: `scripts/create-tables.ts`, `scripts/drop-tables.ts`, `scripts/migrate.ts`, `scripts/seed-data.ts`
- **Backend tests**: 9 files `repositories/*.db.test.ts`, `migration-runner/migrations-table.db.test.ts`, `langchain/agents/assistant-agent.eval.test.ts`, `langchain/agents/create-transaction-agent.eval.test.ts`
- **Lambda handlers**: no change; `lambdas/migrate.ts` keeps its own client
- **GraphQL API**: no change
- **MCP API**: no change
- **Frontend**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The DynamoDB client is wired only in `src/dependencies/`, and the repositories still get it through the constructor
- **Backend Port Interfaces**: complies. The services still get the ports, not the adapters
- **Vendor Independence**: complies. The client still reads its configuration only from environment variables
- **Test Strategy**: complies. The repository tests still use a real database connection
- No violations
