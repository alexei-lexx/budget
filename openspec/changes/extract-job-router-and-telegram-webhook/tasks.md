# Tasks

## 1. Job message types

- [ ] 1.1 Create `backend/src/ports/jobs/telegram-message-job.ts` with `TelegramMessageJob`, moved from `ports/providers/background-job-dispatcher.ts`
- [ ] 1.2 Create `backend/src/ports/jobs/index.ts` with the `BackgroundJob` union, moved from `ports/providers/background-job-dispatcher.ts`
- [ ] 1.3 Remove both types from `ports/providers/background-job-dispatcher.ts` and import `BackgroundJob` from `ports/jobs/index.ts`
- [ ] 1.4 Import `BackgroundJob` from `ports/jobs/index.ts` in `providers/lambda-background-job-dispatcher.ts` and `lambdas/background-job.ts`

## 2. Service mocks

- [ ] 2.1 Create `backend/src/test-utils/services/process-telegram-message-service-mocks.ts` with `createMockProcessTelegramMessageService`
- [ ] 2.2 Create `backend/src/test-utils/services/telegram-bot-service-mocks.ts` with `createMockTelegramBotService`

## 3. Job router

- [ ] 3.1 Write `backend/src/job-router/job-router.test.ts`:
  - happy path: a `telegram-message` event calls `ProcessTelegramMessageService.call` with the parsed input
  - validation failures: an event that is not valid throws, logs the issues, and does not call the service
  - dependency failures: a service failure throws and logs the failure
- [ ] 3.2 Create `backend/src/job-router/job-router.ts` with `createJobRouter({ logger, processTelegramMessageService })`
  - Move the zod schema, the routing, the log messages, and the throw behavior from `lambdas/background-job.ts`
  - Wrap the schema in `z.toZod<BackgroundJob>()`
- [ ] 3.3 Add `resolveJobRouter` to `backend/src/dependencies/index.ts` with `createAsyncSingleton`
- [ ] 3.4 Reduce `lambdas/background-job.ts` to `ensureRuntimeEnv()`, `resolveJobRouter()`, and a call with the raw event

## 4. Telegram webhook

- [ ] 4.1 Write `backend/src/webhooks/telegram.test.ts`:
  - happy path: a message update calls `acceptMessage` and returns 200 with the `sendChatAction` body
  - happy path: an update without a message returns 200 "OK"
  - validation failures: a request without the secret token returns 403
  - validation failures: a request without a body returns 400
  - validation failures: a body that is not a valid update returns 400
  - dependency failures: a failure from `acceptMessage` throws
- [ ] 4.2 Create `backend/src/webhooks/telegram.ts` with `TelegramWebhookRequest`, `TelegramWebhookResponse`, and `createTelegramWebhook({ logger, telegramBotService })`
  - Move the zod schema, the secret check, the service call, the log messages, and the responses from `lambdas/web-handlers/telegram-webhook-handler.ts`
- [ ] 4.3 Add `resolveTelegramWebhook` to `backend/src/dependencies/index.ts` with `createSingleton`
- [ ] 4.4 Reduce `lambdas/web-handlers/telegram-webhook-handler.ts` to reading the secret header and the body, calling `resolveTelegramWebhook()`, and returning its response

## 5. Verification

- [ ] 5.1 Run `npm test` in `backend/`
- [ ] 5.2 Run `npm run typecheck` in `backend/`
- [ ] 5.3 Run `npm run format` in `backend/`
- [ ] 5.4 Run `npm run depcruise` in `backend/`

## Constitution Compliance

- **Backend Hexagonal Architecture**: tasks 3 and 4 move adapter work out of the entry points
- **Backend Port Interfaces**: task 1 moves the job types to `src/ports/jobs/`
- **Test Strategy**: tasks 3.1 and 4.1 write the tests before the code
- **Code Quality Validation**: task 5 runs all required checks
- **Violations**: none
