# Proposal

## Why

The database tooling is in 4 places: `migrations/`, `migration-runner/`, `scripts/table-definitions.ts`, and `utils/dynamodb-helpers.ts`.
`utils/` has the shared Sheriff tag, so Sheriff lets the domain and the services import the DynamoDB helpers.
`truncateAllTables` has its own list of tables, and this list misses the chat messages table and the trend presets table.

## What Changes

- Add the `src/db/` folder for the database tooling
- Move `migrations/` and `migration-runner/` into `src/db/`
- Move `scripts/table-definitions.ts` to `db/table-definitions.ts`
- Move `utils/dynamodb-helpers.ts` to `db/truncate-tables.ts`
- `truncateAllTables` becomes `truncateApplicationTables`, because it does not clear the migrations table
- `truncateApplicationTables` gets the tables from the table definitions and clears all of them except the migrations table
- The table definitions require all table names, so a missing environment variable stops the scripts with a clear error
- The Sheriff config tags `src/db/` as tooling and loses the `TODO` comment about `utils/`
- The dependency-cruiser rule for the DynamoDB helpers covers all of `src/db/` and lets only the scripts, the tests, and the migration Lambda import it
- The constitution gives the new location of the migration files

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
The change affects only developer tooling and tests, so the change sets `skip_specs: true`.

## Impact

- **Backend database tooling**: new `db/`; `migrations/` and `migration-runner/` (moved)
- **Backend utils**: `utils/dynamodb-helpers.ts` (moved)
- **Backend scripts**: `scripts/table-definitions.ts` (moved); imports in `create-tables.ts`, `drop-tables.ts`, `migrate.ts`, and `seed-data.ts`
- **Lambda handlers**: imports in `lambdas/migrate.ts`
- **Backend tests**: new `db/truncate-tables.db.test.ts`; imports in 8 files `repositories/*.db.test.ts`, `migrations-table.db.test.ts`, and the 2 agent eval tests
- **Agent evals**: each run also clears the chat messages table and the trend presets table of the test database
- **Configuration**: `backend/sheriff.config.ts`, `backend/.dependency-cruiser.ts`, `backend/stryker.config.json`
- **Documentation**: `docs/constitution.md`
- **Deployment**: no migration runs again, because the migration history uses timestamps and not file paths
- **GraphQL API, MCP API, frontend, infrastructure**: no change

## Constitution Compliance

- **Data Migrations**: complies. The change updates the location in the constitution together with the files; the other rules stay the same
- **Backend Hexagonal Architecture**: complies. The core and the adapters cannot import `src/db/`
- **Backend Repositories**: complies. `src/db/` contains only tooling, and the application code still uses the repositories for all database access
- **Test Strategy**: complies. The new test is next to its source file and uses a real database connection
- No violations
