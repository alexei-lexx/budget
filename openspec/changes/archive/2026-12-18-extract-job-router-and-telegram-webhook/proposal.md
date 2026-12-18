# Proposal

## Why

Two inbound adapters in `backend/src/lambdas/` mix adapter work with entry-point work.

- `lambdas/background-job.ts` is the background job Lambda entry point
  - It loads the runtime environment
  - It also parses the job event, selects the service for each job type, and calls that service
- `lambdas/web-handlers/telegram-webhook-handler.ts` is the Lambda handler of the Telegram webhook
  - It also checks the secret header, parses the Telegram update, and calls `TelegramBotService`
  - It gets `TelegramBotService` from `dependencies` itself, so tests cannot give it a mock
  - It has no tests
- The GraphQL and MCP paths keep this work apart
  - A Lambda handler in `lambdas/web-handlers/` converts the API Gateway event
  - An adapter without AWS types (`graphql/`, `mcp/`) does the protocol work

The background job type `BackgroundJob` is in `ports/providers/background-job-dispatcher.ts`, next to the dispatcher interface.
The Lambda entry point imports the dispatcher port file only to get this type.

More background job types are expected.
Each new job type adds a branch to the routing code in the entry point.
The zod schema of the job event is checked with `satisfies z.ZodType<BackgroundJob>`.
This check is one-directional: a new `BackgroundJob` member without a zod branch still compiles.

## What Changes

- Add the `ports/jobs/` folder for the background job message types
  - `ports/jobs/telegram-message-job.ts` contains `TelegramMessageJob`
  - `ports/jobs/index.ts` contains the `BackgroundJob` union
  - The dispatcher port imports `BackgroundJob` from `ports/jobs`
- Add the inbound adapter `src/job-router/`
  - It parses a raw job event with a zod schema
  - It calls the service for the job type
  - It throws when the event is not valid or the service returns a failure
  - It gets its services through its factory function
- Check the job schema with `z.toZod<BackgroundJob>()` instead of `satisfies`, so a missing job type fails the typecheck
- Reduce `lambdas/background-job.ts` to entry-point work: load the runtime environment, get the job router from `dependencies`, and pass the raw event to it
- Add the Telegram webhook adapter `src/webhooks/telegram.ts`
  - It checks the secret token, parses the Telegram update, and calls `TelegramBotService`
  - It uses its own request and response types, not the AWS API Gateway types
  - It gets `TelegramBotService` and the logger through its factory function
  - Add tests for the webhook adapter
- Reduce `lambdas/web-handlers/telegram-webhook-handler.ts` to a conversion between the API Gateway event and the adapter
  - It gets the adapter from `dependencies`, as `apollo-handler.ts` gets the Apollo server
  - `lambdas/web.ts` does not change
- Keep the external behavior the same
  - Same job event format, log messages, and failure behavior
  - Same webhook HTTP responses

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. This change is a refactor. The change sets `skip_specs: true`.

## Impact

- **Code**
  - New: `backend/src/ports/jobs/`, `backend/src/job-router/`, `backend/src/webhooks/`
  - Changed: `backend/src/ports/providers/background-job-dispatcher.ts`, `backend/src/providers/lambda-background-job-dispatcher.ts`, `backend/src/lambdas/background-job.ts`, `backend/src/lambdas/web-handlers/telegram-webhook-handler.ts`, `backend/src/dependencies/index.ts`
  - New test mocks: `TelegramBotService` and `ProcessTelegramMessageService`
- **Build and infrastructure**: no change, because the Lambda entry files keep their paths
- **APIs**: no change
- **Out of scope**
  - The constitution text about `src/lambdas` and ports is out of date in more places than this change touches, so a separate change updates it
  - `apollo-handler.ts` and `mcp-handler.ts` stay unchanged
  - Retry behavior for job events that are not valid stays unchanged

## Constitution Compliance

- **Backend Hexagonal Architecture**: the job router and the webhook adapter call only service ports, and the entry points only start the process and delegate
- **Backend Port Interfaces**: services and adapters depend on port types in `src/ports/`; `ports/jobs/` holds message types, not interfaces, like the input types in other ports
- **Input Validation**: the adapters validate the incoming structure with zod; the services keep their own validation
- **Test Strategy**: the new adapter tests are co-located with their source files
- **Vendor Independence**: the webhook adapter has no AWS types; only the Lambda handler converts the API Gateway event
- **Code Quality Validation**: the change passes tests, typecheck, format, and `depcruise`
- **Violations**:
  - The constitution does not list `src/job-router` and `src/webhooks` as inbound adapter folders
  - The constitution says that `src/ports` holds interfaces, but `src/ports/jobs/` holds message types
  - A separate change updates the constitution text
