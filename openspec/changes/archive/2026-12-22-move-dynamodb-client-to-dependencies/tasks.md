# Tasks

The change does not change behavior, so it adds no tests.
The existing tests, `npm run typecheck`, and `npm run depcruise` guard the refactor.

All paths are relative to `backend/src/`, except where a path starts with `backend/`.

## 1. Composition Root and Scripts

- [x] 1.1 Add `dependencies/db.ts` with `resolveDynClient` and `resolveDynDocumentClient` as design.md decision 1 describes; copy the client configuration from `utils/dynamodb-client.ts` and read the environment variables with `requireEnv` as design.md decision 5 describes; verify the configuration values in `git diff` match the removed file
- [x] 1.2 In `dependencies/repositories.ts`, remove the private `resolveDynDocumentClient` and import it from `dependencies/db.ts`; verify `grep -n "DynamoDBDocumentClient" src/dependencies/repositories.ts` finds no match
- [x] 1.3 In `scripts/create-tables.ts`, `scripts/drop-tables.ts`, and `scripts/migrate.ts`, use `resolveDynClient()`; in `scripts/seed-data.ts`, use `resolveDynDocumentClient()`; verify `grep -rn "createDynamoDBClient" src/scripts` finds no match

## 2. Tests

- [x] 2.1 In `repositories/dyn-trend-preset-repository.db.test.ts`, replace `DynamoDBDocumentClient.from(resolveDynDocumentClient())` with `resolveDynDocumentClient()` and remove the unused import, as design.md decision 2 describes; verify `npm run test:db -- src/repositories/dyn-trend-preset-repository.db.test.ts` passes
- [x] 2.2 In `repositories/dyn-account-repository.db.test.ts`, `dyn-atomic-writer.db.test.ts`, `dyn-base-repository.db.test.ts`, `dyn-category-repository.db.test.ts`, `dyn-chat-message-repository.db.test.ts`, `dyn-telegram-bot-repository.db.test.ts`, and `dyn-transaction-repository.db.test.ts`, replace each `DynamoDBDocumentClient.from(createDynamoDBClient())` with `resolveDynDocumentClient()`; in the `hydration - data corruption detection` groups of `dyn-account-repository.db.test.ts` and `dyn-category-repository.db.test.ts`, remove the inner `client` and use the outer `client`, as design.md decision 2 describes; keep the `DynamoDBDocumentClient` import only where the file uses the type; follow the `testing` skill; verify `npm run test:db -- src/repositories` passes
- [x] 2.3 In `migration-runner/migrations-table.db.test.ts`, replace `DynamoDBDocumentClient.from(createDynamoDBClient())` with `resolveDynDocumentClient()`; keep the `DynamoDBDocumentClient` type import for the `client` variable; verify `npm run test:db -- src/migration-runner/migrations-table.db.test.ts` passes
- [x] 2.4 In `langchain/agents/assistant-agent.eval.test.ts` and `langchain/agents/create-transaction-agent.eval.test.ts`, pass `resolveDynDocumentClient()` to `truncateAllTables` and remove the unused imports; verify `npm run typecheck` passes

## 3. Removal and Integration Check

- [x] 3.1 Remove `utils/dynamodb-client.ts`; verify `grep -rn "dynamodb-client\|createDynamoDBClient" src` finds no match
- [x] 3.2 In `backend/`, run `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise`; verify all pass
- [x] 3.3 In `backend/`, run `npm run test:db:recreate`; verify the scripts drop and create the tables without errors

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. Task 1.1 keeps the client wiring in `src/dependencies/`
- **Backend Port Interfaces**: complies. Task 1.2 gives the repositories the same document client through the constructor
- **Test Strategy**: complies. The change adds no business logic, so the existing tests are sufficient; tasks 2.1 to 2.3 keep the real database connection in the repository tests
- **Code Quality Validation**: complies. Task 3.2 runs the full validation pipeline
- No violations
