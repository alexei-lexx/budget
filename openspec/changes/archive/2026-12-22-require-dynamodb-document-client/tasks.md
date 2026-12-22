# Tasks

Each task follows a red-green order where the behavior allows it: change the tests first, verify that they fail, then change the code and verify that they pass.

All paths are relative to `backend/src/`.

## 1. Atomic Writer

- [x] 1.1 In `repositories/dyn-atomic-writer.db.test.ts`, give `DynAtomicWriter` the existing `client` as `documentClient`; follow the `testing` skill; verify `npm run typecheck` fails because `DynAtomicWriter` has no `documentClient` argument
- [x] 1.2 In `repositories/dyn-atomic-writer.ts`, replace the optional `dynamoClient` argument with a required `documentClient: DynamoDBDocumentClient`, as design.md decision 1 describes, and give it `resolveDynDocumentClient()` in `resolveAtomicWriter` in `dependencies/index.ts`; verify `npm run typecheck` passes and `npm test -- src/repositories/dyn-atomic-writer.db.test.ts` passes

## 2. Migration Executor

- [x] 2.1 In `migration-runner/executor.test.ts`, replace the mock of `utils/dynamodb-client` with a mock of `DynamoDBDocumentClient.from`, and check that `acquireLock` and `releaseLock` get the mock document client, as design.md decision 3 describes; follow the `testing` skill; verify `npm test -- src/migration-runner/executor.test.ts` passes, because the current executor already wraps the given client
- [x] 2.2 In `migration-runner/executor.ts`, replace `createDynamoDBDocumentClient(client)` with `DynamoDBDocumentClient.from(client)`; verify `npm test -- src/migration-runner/executor.test.ts` passes

## 3. Helper Removal

- [x] 3.1 Replace `createDynamoDBDocumentClient()` with `DynamoDBDocumentClient.from(createDynamoDBClient())` in `scripts/seed-data.ts`, the `repositories/*.db.test.ts` files, `migration-runner/migrations-table.db.test.ts`, and the 2 `langchain/agents/*.eval.test.ts` files, as design.md decision 2 describes; verify `npm run typecheck` passes
- [x] 3.2 Remove `createDynamoDBDocumentClient` and its unused imports from `utils/dynamodb-client.ts`; verify `grep -rn "createDynamoDBDocumentClient" src` finds no match and `npm run typecheck` passes

## 4. Integration Check

- [x] 4.1 In `backend/`, run `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise`; verify all pass

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. Task 1.2 makes the composition root give the writer its client
- **Backend Port Interfaces**: complies. Task 1.2 wires the writer in `dependencies/`
- **Data Migrations**: complies. Task 2.2 still gives each migration the DynamoDB client
- **Test Strategy**: complies. Tasks 1.1 and 3.1 keep the repository tests on a real database, and task 2.1 keeps the executor test a unit test
