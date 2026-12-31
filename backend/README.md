# Backend

GraphQL API server for the Personal Finance Tracker application.

## Additional Prerequisites

- Docker and Docker Compose installed (for DynamoDB Local in development)
- Auth stack deployed (see [infra-cdk/README.md](../infra-cdk/README.md#development-setup))

## Development Setup

1. `npm install` - Install dependencies
2. `cp .env.example .env` - Copy development environment template
3. `cp .env.test.example .env.test` - Copy test environment template
4. Edit `.env` to set environment variables; typically only:
   - `AUTH_CLIENT_ID`
   - `AUTH_ISSUER`
   - `AWS_BEARER_TOKEN_BEDROCK`
5. `npm run db:start` - Start DynamoDB Local
6. `npm run db:create` - Create tables
7. `npm run dev` - Start the development server on http://localhost:4100

## Database (Development & Test)

Uses DynamoDB Local running in Docker with a named volume for data persistence.

### Database access:

- **DynamoDB Local**: http://localhost:4102
- **Admin UI**: http://localhost:4103

### Database Scripts

**Container Management:**

- `npm run db:start` - Start DynamoDB Local container (detached mode)
- `npm run db:stop` - Stop and remove DynamoDB Local container

**Table Management (Development):**

- `npm run db:create` - Create all tables (skips existing tables)
- `npm run db:drop` - Delete all tables ⚠️ **Destroys all data**
- `npm run db:recreate` - Drop and recreate all tables ⚠️ **Destroys all data**

**Data Management (Development):**

- `npm run db:seed` - Populate database with sample data
  - ⚠️ **Erases all existing data**
  - Requires at least one user in the database
    - Sign in with Cognito once, or
    - Set the environment variable `DEV_USER_EMAIL` to the email of a user that already exists in Cognito
      - In `.env`, or for one run: `DEV_USER_EMAIL=user@example.com npm run db:seed`
  - Creates sample data for that user
- `npm run migrate` - Run pending data migrations
  - Safe for production use
  - Tracks migration history in migrations table
  - Idempotent (safe to run multiple times)

**Table Management (Test Environment):**

- `npm run test:db:create` - Create test tables (uses `.env.test`)
- `npm run test:db:drop` - Delete test tables ⚠️ **Destroys all test data**
- `npm run test:db:recreate` - Drop and recreate test tables ⚠️ **Destroys all test data**

**Use Cases:**

- **First-time setup**: `npm run db:start`, then `npm run db:create`
- **Apply schema changes**: `npm run db:recreate` (local development only)
- **Reset to empty tables**: `npm run db:recreate`
- **Seed sample data for existing users**: `npm run db:seed`
- **Production schema changes**: Use the migration framework (never drop tables)

## MCP Server

The dev server exposes an MCP endpoint at `http://localhost:4100/mcp` (Streamable HTTP transport), available once `npm run dev` is running.

**Getting a connection URL:**

1. Open the frontend app in a browser (http://localhost:4101)
1. Sign in
1. Go to the Settings page (http://localhost:4101/settings) → `MCP Connection` and copy the URL

**Using [MCP Inspector](https://github.com/modelcontextprotocol/inspector):**

```
npx @modelcontextprotocol/inspector
```

In the Inspector UI, set Transport Type to `Streamable HTTP`, paste the copied URL as Server URL, and Connect.

**Guide tokens:** every tool except `load_guides` requires a `guideTokens` argument. Call `load_guides` first, then copy its returned token(s) into subsequent tool calls (e.g. `get_accounts`).

## Mastra Studio

`npm run mastra:dev` starts [Mastra Studio](https://mastra.ai/docs/studio/overview), a local UI for Mastra agents, workflows, and tools, on http://localhost:4105.

To run an agent for a user:

1. Copy the user `id` from the `Users` table in the [Admin UI](http://localhost:4103)
2. On the `Chat` tab of the agent, click `Request context` below the message field and save `{ "userId": "<id>", "today": "YYYY-MM-DD", "isVoiceInput": false }`
3. Send a message

The agent calls a real model and writes to the local database.
To try an OpenAI model, open the model picker and change the provider from `Mastra Gateway` to `OpenAI` first.

Mastra Studio keeps traces, the eval dataset, and all experiments in the `.mastra-db` folder.
Delete the folder to remove all of them.

### Evals

Evals measure how well an agent does its task.

1. Run `npm run mastra:evals:dataset` the first time and after each change to the cases in `src/mastra/evals/`
2. In Mastra Studio, open a dataset and click `New experiment`
3. Select the eval workflow as the target, keep `Scorers` empty, and run the experiment

To start an experiment from the terminal while Mastra Studio runs:

```bash
npx mastra api --url http://localhost:4105 experiment run create-transaction '{"targetType":"workflow","targetId":"create-transaction-eval"}'
```

## Quality Checks

- `npm run depcruise` - Check dependency rules with [dependency-cruiser](https://github.com/sverweij/dependency-cruiser)
- `npm run format` - Run Prettier and ESLint to check and fix code style
  - ESLint also checks the hexagonal layer rules with [Sheriff](https://github.com/softarc-consulting/sheriff)
- `npm run test:db` - Run database-related tests only (`*.db.test.ts`)
- `npm run test:evals` - Run agent evals with a real model and record the scores in [Phoenix](https://arize.com/docs/phoenix) (`*.eval.test.ts`, don't run in CI, only for local development)
  - `npm run phoenix:start` - Start Phoenix before the evals
  - `npm run phoenix:stop` - Stop Phoenix after the evals
  - `EVAL_EXPERIMENT_NAME=my-change npm run test:evals` - Set the Phoenix experiment name (random when not set)
  - `PHOENIX_TEST_REPETITIONS=3 npm run test:evals` - Run each case 3 times
  - `PHOENIX_TEST_TRACKING=false npm run test:evals` - Run without Phoenix
  - [Open Phoenix UI](http://localhost:4104)
- `npm run test:unit` - Run unit tests only (excluding database tests and evals)
- `npm run test` - Run unit and database tests (excludes evals)
- `npm run typecheck` - Run TypeScript type checker
- `npm run stryker` - Run [Stryker](https://stryker-mutator.io/) mutation testing on unit tests (HTML report in `reports/mutation/`)
  - `npm run stryker -- --mutate src/file.ts` - One file only
