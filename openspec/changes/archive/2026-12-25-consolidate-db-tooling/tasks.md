# Tasks

All paths are relative to `backend/src/`, except where a path starts with `backend/` or `docs/`.
Run all commands in `backend/`.
Use `git mv` for each move, so that Git keeps the file history.

## 1. Table Definitions and Truncation

- [x] 1.1 Move `scripts/table-definitions.ts` to `db/table-definitions.ts` and `utils/dynamodb-helpers.ts` to `db/truncate-tables.ts`; update the imports in the scripts, the `*.db.test.ts` files, and the 2 agent eval tests; verify `npm run typecheck` passes and `grep -rn "dynamodb-helpers" src` finds no match
- [x] 1.2 Add `db/truncate-tables.db.test.ts` with a test for `truncateApplicationTables`: put 1 item in each of the 8 tables, call the function, then expect that the 7 application tables are empty and the migrations table keeps its item; write the table names and keys in the test and do not read them from `tableDefinitions`; remove the migrations item after the test; follow the `testing` skill; verify the test fails because the chat messages table and the trend presets table keep their items
- [x] 1.3 Rename `truncateAllTables` to `truncateApplicationTables` and change it as design.md decision 2 describes; verify `npm run test:db -- src/db/truncate-tables.db.test.ts` passes
- [x] 1.4 In `backend/sheriff.config.ts`, add `db: "type:tool"` and remove the `TODO` comment above `utils`; in `backend/.dependency-cruiser.ts`, change the `not-to-dynamodb-utils` rule as design.md decision 5 describes; verify `npm run depcruise` passes, and that it fails for a temporary import of `db/truncate-tables` in `lambdas/web.ts`
- [x] 1.5 In `db/table-definitions.ts`, read the table names with `requireEnv` as design.md decision 3 describes; remove the checks for a missing name from `truncateApplicationTables`, `create-tables.ts`, and `drop-tables.ts`; name the loop variable `tableDefinition` in both scripts; verify `npm run test:db:recreate` passes, and that `create-tables.ts` fails with a clear error when a table name is not set

## 2. Migrations

- [x] 2.1 Move `migrations/` to `db/migrations/` and `migration-runner/` to `db/migration-runner/`; update the imports in `lambdas/migrate.ts`, `scripts/migrate.ts`, and `migrations-table.db.test.ts`; verify `npm run typecheck` passes and `npm test -- src/db/migration-runner` passes
- [x] 2.2 In `backend/sheriff.config.ts`, replace the `migration-runner` and `migrations` entries with `db/migration-runner` and `db/migrations` as design.md decision 4 describes; verify `npm run lint` reports no Sheriff errors
- [x] 2.3 In `backend/stryker.config.json`, change `!src/migrations/**` to `!src/db/migrations/**`; in `docs/constitution.md`, change `backend/src/migrations/` to `backend/src/db/migrations/`; verify `git grep -nE "src/(migrations|migration-runner)" -- . ':!openspec'` finds no match

## 3. Integration Check

- [x] 3.1 Run `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise`; verify all pass
- [x] 3.2 Run `npm run test:db:recreate`; verify the scripts drop and create all 8 tables without errors
- [x] 3.3 Run `npm run build:bundle:migrate`; verify the build of the migration Lambda passes

## Constitution Compliance

- **Data Migrations**: complies. Task 2.3 updates the location in the constitution
- **Backend Hexagonal Architecture**: complies. Tasks 1.4 and 2.2 keep the layer checks for the new folder
- **Test Strategy**: complies. Task 1.2 adds the test before the change in task 1.3
- **Code Quality Validation**: complies. Task 3.1 runs the full validation pipeline
- No violations
