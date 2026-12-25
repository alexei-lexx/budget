# Design

## Context

See proposal.md - Why.

- `truncateTable` clears 1 table; the database tests and `scripts/seed-data.ts` use it
- `truncateAllTables` clears 5 tables; only the 2 agent eval tests use it
- `scripts/table-definitions.ts` lists all 8 tables with their key schemas; the sort key of the chat messages table is `sessionSortKey`, not `id`
- The table definitions read the table names from `process.env` at import, so a name can be `undefined`, and each caller must check it
- `migrations/` and `migration-runner/` each have an `index.ts`, so Sheriff treats each of them as a barrel module
- Sheriff does not check `*.test.ts` files
- The dependency-cruiser rule `not-to-dynamodb-utils` limits imports of `^src/utils/dynamodb`
- `migrations-table.ts` stores the timestamp of each migration, not its file path

A trial of the move in a copy of the backend confirmed the Sheriff and dependency-cruiser decisions below.
In that trial, `npm run typecheck` and `npm run depcruise` passed, and ESLint reported only import order errors that `npm run format` fixes.

## Goals / Non-Goals

**Goals:**

- 1 folder for all database tooling
- 1 list of tables for the create, drop, and truncate operations
- Only the scripts, the tests, and the migration Lambda can import `src/db/`

**Non-Goals:**

- Changes to the tables that `scripts/seed-data.ts` clears; `truncateApplicationTables` would also delete the local users and Telegram bots
- Changes to `truncateTable`; it reads only the first scan page (up to 1 MB), which is sufficient for test data
- Changes to `utils/require-env.ts`
- Changes to the migration runner or to the migrations

## Decisions

### 1. Layout of `src/db/`

```
src/db/
  migrations/
  migration-runner/
  table-definitions.ts
  truncate-tables.ts
  truncate-tables.db.test.ts
```

`create-tables.ts`, `drop-tables.ts`, `migrate.ts`, and `seed-data.ts` stay in `scripts/`, because they are entry points.

Alternative: move only the helpers to `repositories/utils/`.
Rejected, because `seed-data.ts` is an entry point and cannot import a repository module.

Alternative: move the helpers to `test-utils/`.
Rejected, because the `not-to-test-utils` rule blocks imports from `seed-data.ts`.

### 2. `truncateApplicationTables` uses the table definitions

`truncateAllTables` gets the name `truncateApplicationTables`, because it does not clear the migrations table.
The function goes through `tableDefinitions` and skips the table with the name in `MIGRATIONS_TABLE_NAME`.
It gets the partition key and the sort key from the `HASH` and `RANGE` entries of `KeySchema`, then calls `truncateTable`.
It throws an error if a definition has no partition key, because the AWS types make the key schema optional.
The migrations table keeps its data, because it records which migrations already ran.

Alternative: add the 2 missing tables to the current list.
Rejected, because the list can miss the next new table.

### 3. The table definitions require the table names

`table-definitions.ts` reads each name with `requireEnv`, and the `TableDefinition` type makes `TableName` a required string.
A missing or empty variable stops the script at import with the error `<NAME> environment variable is required`.
The callers do not check the name, so the checks in `create-tables.ts` and `drop-tables.ts` go away.

Alternative: check the name in each caller.
Rejected, because the create and drop scripts only log the error and continue, so a missing variable is easy to miss.

### 4. 3 Sheriff entries with the tag `type:tool`

The config has entries for `db`, `db/migrations`, and `db/migration-runner`.
1 entry for `db` is not sufficient: Sheriff gives a nested barrel module without its own entry the tag `noTag`, and then the entry points cannot import it.
The 3 entries also keep the check that blocks deep imports into `migration-runner/`.

### 5. dependency-cruiser keeps a rule for `src/db/`

Sheriff lets all entry points import `type:tool`, and this includes all Lambda handlers and the development server.
The dependency-cruiser rule stays, so that only the entry points that need `src/db/` can import it.

- The rule covers all of `src/db/`, so it also covers new files in the folder
- Only the tests, `src/scripts/`, `src/lambdas/migrate.ts`, and `src/db/` itself can import these files
- The rule gets the name `not-to-db`, after the folder that it covers

The current exceptions for `src/dependencies/` and `src/repositories/dyn` go away, because no file there imports these modules, except for tests.

Alternative: cover only `truncate-tables.ts`, the only file that can clear tables.
Rejected, because a rule for the folder is easier to understand and covers new files.
The migrations and the migration Lambda can import `truncate-tables.ts`; code review covers this case.

### 6. Stryker excludes the new migrations path

The `!src/migrations/**` pattern in `stryker.config.json` becomes `!src/db/migrations/**`.
Without this change, Stryker starts to mutate the migrations and shows no error.
The ESLint pattern `**/migrations/**` still matches the new path.

## Risks / Trade-offs

- [A new table definition makes `truncateApplicationTables` clear the new table] → This is the intended behavior; the function runs only in the eval tests against the test database
- [The name `db` suggests that application queries belong there] → Sheriff blocks imports of `src/db/` from the core and the adapters
- [A local environment file does not set a table name] → The create, drop, and seed scripts stop with a clear error; `.env.example` and `.env.test` set all 8 names
- [A file still imports an old path] → `npm run typecheck` fails
- [The move breaks the migration Lambda bundle] → `npm run build:bundle:migrate` builds it before the deployment
- [Another branch adds a migration in the old folder] → Git usually detects the folder rename; the rebase of that branch needs a check

## Constitution Compliance

- **Data Migrations**: complies. The migrations stay versioned, and the constitution gets the new path in the same change
- **Backend Hexagonal Architecture**: complies. `backend/sheriff.config.ts` still enforces the layer rules
- **Backend Repositories**: complies. The application code still uses the repositories for all database access
- **Test Strategy**: complies. `truncate-tables.db.test.ts` is next to its source file
- No violations
