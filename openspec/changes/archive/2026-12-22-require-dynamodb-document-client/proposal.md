# Proposal

## Why

`DynAtomicWriter` creates its own DynamoDB document client when no client is given.
The composition root gives it no client, so in production it uses a different client from all the other repositories.
The other repositories get the shared document client through a required constructor argument.

`createDynamoDBDocumentClient` only wraps `DynamoDBDocumentClient.from` and creates a client when none is given.
This hidden default is the cause of the problem above.

## What Changes

- `DynAtomicWriter`: replace the optional `dynamoClient` argument with a required `documentClient` argument
- Composition root: give `DynAtomicWriter` the shared document client
- `utils/dynamodb-client.ts`: remove `createDynamoDBDocumentClient`
- Migration executor: create the document client with `DynamoDBDocumentClient.from`
- Migration executor test: mock `DynamoDBDocumentClient.from` instead of `createDynamoDBDocumentClient`
- Seed script, repository tests, migrations table test, and agent eval tests: create the document client with `DynamoDBDocumentClient.from(createDynamoDBClient())`

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
No behavior that a spec describes changes, so the change sets `skip_specs: true`.

## Impact

- **Backend repositories**: `repositories/dyn-atomic-writer.ts` and the `*.db.test.ts` files
- **Backend dependencies**: `dependencies/index.ts`
- **Backend utils**: `utils/dynamodb-client.ts`
- **Backend migration runner**: `migration-runner/executor.ts` and its test, `migration-runner/migrations-table.db.test.ts`
- **Backend scripts**: `scripts/seed-data.ts`
- **Backend agents**: the 2 agent eval tests
- **GraphQL API**: no change
- **MCP API**: no change
- **Frontend**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The composition root decides which client each adapter uses
- **Backend Port Interfaces**: complies. `dependencies/` wires the writer, as it wires the other repositories
- **Data Migrations**: complies. Each migration still gets the DynamoDB client as its only dependency
- **Test Strategy**: complies. The repository tests still use a real database
- No violations
