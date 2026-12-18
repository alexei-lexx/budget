# Design

## Context

See proposal.md - Why.

Current state:

- `lambdas/background-job.ts` is the background job Lambda entry point
  - It loads the runtime environment and parses the job event with zod
  - It gets `ProcessTelegramMessageService` from `dependencies` and calls it
- `lambdas/web-handlers/telegram-webhook-handler.ts` is called by `lambdas/web.ts`
  - It checks the secret header, parses the Telegram update, and calls `TelegramBotService`
  - It gets `TelegramBotService` and the logger from `dependencies`
- `apollo-handler.ts` and `mcp-handler.ts` only convert the API Gateway event, and `graphql/` and `mcp/` do the protocol work
- `LambdaBackgroundJobDispatcher` sends a `BackgroundJob` as JSON with an async Lambda invocation
- The GraphQL and MCP adapters are built by factory functions (`createApolloServer`, `createAuthenticatedMcpServer`) that `dependencies` calls

Constraints:

- An AWS Lambda handler gets only the event and the context, so the entry point must get its objects from `dependencies`
- The bundle entry files `src/lambdas/background-job.ts` and `src/lambdas/web.ts` keep their paths, because `package.json` and the CDK stack refer to them

## Goals / Non-Goals

**Goals:**

- Entry points only load the runtime environment, get an adapter from `dependencies`, and delegate to it
- Adapters get their services through their factory functions and do not import `dependencies`

**Non-Goals:**

- No change to the job event format, the log messages, or the webhook HTTP responses
- No change to the retry behavior or the failure destination of the background job Lambda
- No change to `apollo-handler.ts` and `mcp-handler.ts`

## Decisions

### 1. The job router is an inbound adapter

The job router converts a Lambda job event into a service call.
This is the same work that GraphQL resolvers do for a GraphQL operation.
The selection of a service for each job type is not a business rule, because it does not use domain state.

- Alternative: a core service that receives every job and calls the other services
  - Rejected: the entry point still depends on a service port, and routing on a message type moves into the core

### 2. Job message types live in `ports/jobs/`

- `ports/jobs/telegram-message-job.ts` contains `TelegramMessageJob`
- `ports/jobs/index.ts` contains the union `BackgroundJob`
- The dispatcher port uses `BackgroundJob` as its parameter type
- The job router checks its zod schema against `BackgroundJob`

The application defines the job format, so one definition is sufficient for the sender and the receiver.
Both adapters depend on a type in the core, which is the permitted dependency direction.

`index.ts` joins all job types of the folder, as `migrations/index.ts` lists all migrations.
A new job type gets its own file and a member in the union in `index.ts`.
`index.ts` contains only the union and does not export the job types again.

- Alternative: keep the types in `ports/providers/background-job-dispatcher.ts`
  - Rejected: the job router imports an outbound port file that it does not use
- Alternative: the job router defines its own job types, and a round-trip test compares them with the dispatcher types
  - Rejected: two definitions of one contract, and a test instead of the compiler finds the differences

### 3. The adapter folder is `src/job-router/`

The adapter parses one job and sends it to one service.
The name tells this role.

- Alternative: `src/jobs/`
  - Rejected: the name implies a collection of jobs
- Alternative: `src/job-runner/`
  - Rejected: the Lambda runs the jobs, not the adapter

### 4. The adapter factories receive their dependencies

The job router factory:

```ts
createJobRouter(processTelegramMessageService, logger): (rawEvent: unknown) => Promise<void>
```

The webhook factory:

```ts
createTelegramWebhook(telegramBotService, logger):
  (request: TelegramWebhookRequest) => Promise<TelegramWebhookResponse>
```

`dependencies` builds each adapter once:

- `resolveJobRouter` uses `createAsyncSingleton`, because `resolveProcessTelegramMessageService` is async
- `resolveTelegramWebhook` uses `createSingleton`

The Lambda handlers call these functions after `ensureRuntimeEnv()`.
The services need the runtime environment, so the entry points cannot build the adapters when the module loads.

- Alternative: the factory receives one getter for each service, and calls the getter when a job of that type arrives
  - Rejected for now: one job type exists, and each invocation already builds `ProcessTelegramMessageService`
  - Use getters when a new job type needs an expensive service

### 5. The job schema uses `z.toZod<BackgroundJob>()`

```ts
const backgroundJobSchema = z.toZod<BackgroundJob>()(
  z.discriminatedUnion("type", [telegramMessageJobSchema]),
);
```

`z.toZod` returns the schema without change at runtime.
At compile time, it requires that the schema output type is equal to `BackgroundJob`.
A new `BackgroundJob` member without a zod branch causes a typecheck error.

- Alternative: `satisfies z.ZodType<BackgroundJob>`
  - Rejected: it checks only that the schema output is assignable to `BackgroundJob`, and a subset of the union is assignable

### 6. The Telegram webhook splits into a Lambda handler and an adapter

The split follows the GraphQL and MCP paths:

| Lambda handler (`lambdas/web-handlers/`) | Adapter                |
| ---------------------------------------- | ---------------------- |
| `apollo-handler.ts`                      | `graphql/`             |
| `mcp-handler.ts`                         | `mcp/`                 |
| `telegram-webhook-handler.ts`            | `webhooks/telegram.ts` |

The adapter `webhooks/telegram.ts`:

- Checks the secret token, parses the Telegram update with zod, and calls `TelegramBotService`
- Keeps the zod schema of the Telegram update, because Telegram defines that format
- Uses its own types without AWS types:
  - `TelegramWebhookRequest`: `{ secretToken: string | undefined; body: string | undefined }`
  - `TelegramWebhookResponse`: `{ statusCode: number; headers?: Record<string, string>; body: string }`

The Lambda handler `telegram-webhook-handler.ts`:

- Reads the `x-telegram-bot-api-secret-token` header and the body from the API Gateway event
- Gets the adapter with `resolveTelegramWebhook()` and calls it
- Returns the adapter response, which is a valid `APIGatewayProxyResultV2`

The name "handler" stays with the Lambda code.
The `src/webhooks/` folder matches the `/webhooks/*` URL path in `lambdas/web.ts`.

- Alternative: move the full handler to `src/webhooks/` and keep the API Gateway types
  - Rejected: the adapter stays a Lambda handler in a different folder

### 7. Failure behavior does not change

- The job router logs and throws when the event is not valid
- The job router logs and throws when the service returns a failure
- AWS Lambda retries a failed async invocation, as before

## Risks / Trade-offs

- [The job router builds `ProcessTelegramMessageService` on each cold start, also for a job of a different type] → Only one job type exists; use getters (Decision 4) when a new job type needs an expensive service
- [The `z.toZod` error message is long] → The message contains `types do not match` with the expected type and the received type
- [`ports/jobs/` holds message types, not interfaces] → Other ports also export input types; a separate change updates the constitution text about ports
- [The Lambda handler of the webhook has no test] → It only copies two fields from the event; the adapter tests cover the behavior

## Migration Plan

- Deploy as usual, because the Lambda entry file paths do not change
- To roll back, revert the change and deploy

## Constitution Compliance

- **Backend Hexagonal Architecture**: the job router and the webhook adapter are inbound adapters that call service ports; the entry points do not call services
- **Backend Port Interfaces**: the dispatcher port and the job router depend on the job types in `src/ports/jobs/`; adapters are wired in `src/dependencies/`
- **Input Validation**: the adapters validate the incoming structure with zod; the services keep their business validation
- **Test Strategy**: the adapter tests are co-located; adapter tests are optional in the constitution, and this change adds them because the old handlers had no isolated tests
- **Vendor Independence**: the webhook adapter has no AWS types; only the Lambda handler converts the API Gateway event
- **Violations**:
  - The constitution does not list `src/job-router` and `src/webhooks` as inbound adapter folders
  - The constitution says that `src/ports` holds interfaces, but `src/ports/jobs/` holds message types
  - A separate change updates the constitution text
