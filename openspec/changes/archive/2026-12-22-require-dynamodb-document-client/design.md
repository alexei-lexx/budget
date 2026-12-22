# Design

## Context

See proposal.md - Why.

- `DynBaseRepository` and the repositories get a required `documentClient: DynamoDBDocumentClient` argument
- `dependencies/index.ts` gives them `resolveDynDocumentClient()`, a private singleton
- `DynAtomicWriter` sends `TransactWriteCommand` from `@aws-sdk/lib-dynamodb`, so it needs a document client
- `executeMigrations` gets a `DynamoDBClient`, gives it to each migration, and wraps it in a document client for the migrations table
- `DynamoDBDocumentClient.from` reads the configuration of the client it wraps, so it fails on an empty object such as `{} as DynamoDBClient`

## Goals / Non-Goals

**Goals:**

- `DynAtomicWriter` gets its document client the same way as the other repositories
- No code creates a DynamoDB client as a hidden default

**Non-Goals:**

- A new location for `createDynamoDBClient`
- Changes to `utils/dynamodb-helpers.ts`
- Changes to `LambdaBackgroundJobDispatcher`

## Decisions

### 1. The writer takes a required document client

`DynAtomicWriter` gets `documentClient: DynamoDBDocumentClient`, with the same name and type as `DynBaseRepository`.

Alternative: keep a `DynamoDBClient` argument and wrap it in the writer.
Rejected, because the writer would then create its own document client, and the composition root could not share one.

### 2. Callers outside the composition root call `DynamoDBDocumentClient.from`

The seed script and the tests use `DynamoDBDocumentClient.from(createDynamoDBClient())`.

Alternative: export `resolveDynDocumentClient` from `dependencies/index.ts`.
Rejected, because the export would exist only for scripts and tests, and the repository tests would then load the full composition root.

### 3. The executor test mocks `DynamoDBDocumentClient.from`

The test mocks `DynamoDBDocumentClient.from` to return a mock document client.
The test gives `executeMigrations` an empty object as the DynamoDB client.
The test checks that `acquireLock` and `releaseLock` get the mock document client.
The test depends on how the executor creates the document client, but no request can leave the test.

Alternative: give `executeMigrations` a real DynamoDB client.
Rejected, because a missing mock then sends a real request.
With `.env.test`, `new DynamoDBClient({})` sends the request to AWS, and `new DynamoDBClient({ region: "local" })` sends it to DynamoDB Local.

Alternative: `executeMigrations` gets both clients.
Rejected, because the caller would then have to keep both clients consistent.

## Risks / Trade-offs

- [Transaction writes now use the shared client] → The shared client has the same configuration, because both clients came from `createDynamoDBClient`
- [Each test file has a longer line to create the document client] → The line is short and has no hidden default

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The composition root gives each adapter its client
- **Backend Port Interfaces**: complies. `dependencies/` wires the writer
- **Data Migrations**: complies. Each migration still gets the DynamoDB client as its only dependency
- **Test Strategy**: complies. The repository tests use a real database, and the executor test stays a unit test
- No violations
