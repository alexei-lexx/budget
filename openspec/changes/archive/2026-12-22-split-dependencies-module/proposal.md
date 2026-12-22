# Proposal

## Why

`backend/src/dependencies/index.ts` wires all adapters to ports in one file of 404 lines with about 40 resolvers.
The file is hard to read and hard to navigate.

## What Changes

- Split `dependencies/index.ts` into one file for each layer: `logger.ts`, `repositories.ts`, `services.ts`, `ai.ts`, `telegram.ts`, `inbound-adapters.ts`
- Remove `dependencies/index.ts`; the importers import from the new files directly
- Remove the section comments, because the name of each new file names its group of resolvers
- Make the imports between the new files go in one direction only, so that they have no cycles
- Export `resolveTelegramBotRepository` from `repositories.ts`, because `telegram.ts` uses it
- Keep the other resolvers that are not exported today unexported, in the only file that uses them
- Change the `no-circular` dependency-cruiser rule from `warn` to `error`, so that CI fails on a new import cycle anywhere in `backend/src`

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
The change does not change behavior, so the change sets `skip_specs: true`.

## Impact

- **Backend dependencies**: `dependencies/index.ts` (removed), 6 new files in `dependencies/`
- **Backend importers**: `dev/index.ts`, `lambdas/web.ts`, `lambdas/background-job.ts`, `lambdas/web-handlers/apollo-handler.ts`, `lambdas/web-handlers/mcp-handler.ts` and its test, `lambdas/web-handlers/telegram-webhook-handler.ts`, `scripts/seed-data.ts`, `test-utils/agent-evals.ts`, `langchain/agents/assistant-agent.eval.test.ts`, `langchain/agents/create-transaction-agent.eval.test.ts`
- **Backend tooling**: `.dependency-cruiser.ts`
- **GraphQL API**: no change
- **MCP API**: no change
- **Frontend**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The adapters are still wired to ports only in `src/dependencies/`
- **Backend Port Interfaces**: complies. The resolvers still give the ports to the services, not the adapters
- **Code Quality Validation**: complies. `npm run depcruise` fails on import cycles after the change
- No violations
