# Design

## Context

See proposal.md - Why.

- `createSingleton` in `utils/dependency-injection.ts` makes a lazy singleton; the other resolvers in `src/dependencies/` use it
- `requireEnv` in `utils/require-env.ts` throws an error when a variable is missing; the other resolvers in `src/dependencies/` use it
- `DynamoDBDocumentClient.from` returns a document client that shares the configuration and the middleware stack of the client it wraps
- The client uses DynamoDB Local when `NODE_ENV` is `development` or `test`; `.env.test` sets `NODE_ENV=test`
- `lambdas/migrate.ts` creates `new DynamoDBClient({})` itself and does not use `utils/dynamodb-client.ts`
- The dependency-cruiser rule `not-to-dynamodb-utils` limits imports of `^src/utils/dynamodb` to the data layer, `src/dependencies/`, the scripts, and the tests
- No dependency-cruiser rule limits imports of `src/dependencies/`

## Goals / Non-Goals

**Goals:**

- 1 low-level client and 1 document client for each process
- The client gets the same configuration values as before
- A missing environment variable stops the process with a clear error

**Non-Goals:**

- Changes to `lambdas/migrate.ts`
- A dependency-cruiser rule that limits imports of `src/dependencies/`
- Changes to `utils/dynamodb-helpers.ts`; the `not-to-dynamodb-utils` rule still covers it

## Decisions

### 1. 2 singletons in `dependencies/db.ts`

`resolveDynClient` returns the low-level `DynamoDBClient`.
`resolveDynDocumentClient` wraps `resolveDynClient()` with `DynamoDBDocumentClient.from`.
The scripts `create-tables`, `drop-tables`, and `migrate` need the low-level client, because they send table commands or call `runMigrations`.
The repositories, the seed script, and the tests need the document client.

Alternative: export only the document client.
Rejected, because the table scripts and `runMigrations` take a `DynamoDBClient`.

Alternative: keep `utils/dynamodb-client.ts` and wrap it in a singleton in `dependencies/`.
Rejected, because only `dependencies/db.ts` would call it, and the configuration reads environment variables, which is the job of `src/dependencies/`.

### 2. Callers use the document client as it is

The callers replace `DynamoDBDocumentClient.from(createDynamoDBClient())` with `resolveDynDocumentClient()`.
They do not wrap the result again with `DynamoDBDocumentClient.from`.
This also applies to `dyn-trend-preset-repository.db.test.ts`, which wraps the result again in the working tree.
The tests in the `hydration - data corruption detection` groups use the `client` of the outer `describe` and do not resolve the client again.
A file keeps its import of `DynamoDBDocumentClient` only when it uses the type.

### 3. `lambdas/migrate.ts` stays unchanged

In production `NODE_ENV` is not `development` or `test`, so `resolveDynClient()` and `new DynamoDBClient({})` give the same client.
The change keeps the Lambda as it is, because the deployment runs it and the refactor does not need it.

### 4. No new dependency-cruiser rule

The client moves from `src/utils/` to `src/dependencies/`, so the `not-to-dynamodb-utils` rule no longer covers it.
No rule limits imports of `src/dependencies/`, so a service can import `dependencies/db.ts` and no check fails.
A rule for `src/dependencies/` covers all resolvers, not only the client, so it is a separate change.

### 5. `requireEnv` for the client configuration

`db.ts` reads `AWS_REGION` with `requireEnv`.
In the `isLocalEnvironment` branch, `db.ts` reads `DYNAMODB_ENDPOINT`, `AWS_ACCESS_KEY_ID`, and `AWS_SECRET_ACCESS_KEY` with `requireEnv`.
Outside the local environment, the Lambda role gives the credentials, so only `AWS_REGION` is necessary.
The factory calls `requireEnv`, so the error occurs at the first `resolveDynClient()` call, not at import.

Alternative: keep `|| ""`.
Rejected, because an empty value hides a missing variable, and the other resolvers use `requireEnv`.

Alternative: require all 4 variables in all environments.
Rejected, because production does not set the endpoint or the access keys.

## Risks / Trade-offs

- [A file still imports `utils/dynamodb-client`] → `npm run typecheck` and `npm run depcruise` fail
- [The test files share 1 client in a process] → Each Vitest worker loads its own module graph, so each test file gets its own singleton; the document client has no state between commands
- [The scripts hold 1 client for the full run] → The scripts already created 1 client at module load
- [A service imports `dependencies/db.ts`] → Code review; a separate change can add a dependency-cruiser rule
- [A local environment file does not set a DynamoDB variable] → The first client use throws `<NAME> environment variable is required`; `.env`, `.env.example`, and `.env.test` set all 4 variables
- [Production does not set `AWS_REGION`] → The Lambda runtime always sets `AWS_REGION`

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The client is wired only in `src/dependencies/`
- **Backend Port Interfaces**: complies. The services still get the ports, not the adapters
- **Vendor Independence**: complies. Only `src/dependencies/` reads the client configuration from environment variables
- **Code Quality Validation**: complies. `npm run typecheck` and `npm run depcruise` find imports of the removed module
- No violations
