# Proposal

## Why

7 of the 15 services declare an `XService` interface next to an `XServiceImpl` class.
The other 8 services export only a class.
Consumers of these 8 services depend on the class, not on a contract.
The constitution does not state the pattern, so new services do not follow it.

Some tests also build service mocks by hand, although a mock factory exists or is easy to add.
3 tests of the existing services declare the service under test with the interface type, although each test builds one class.
`TransferService` lists `delete` before `update`, which breaks the "Method Ordering" rule in `docs/code-style.md`.

## What Changes

- Add an `XService` interface and rename the class to `XServiceImpl` in 8 services
  - `ByCategoryReportService`
  - `CreateTransactionFromTextService`
  - `ExpenseTrendService`
  - `ProcessTelegramMessageService`
  - `TelegramBotService`
  - `TransferService`
  - `TrendPresetService`
  - `UserService`
- Put each interface in the file of its service, as the 7 other services do
- Add `createMockAssistantChatService` to `test-utils/services/`
- Use the mock factories in the 2 tests that build service mocks by hand
  - `services/process-telegram-message-service.test.ts`
  - `langchain/tools/create-transaction.test.ts`
- Use the class type for the service under test in 11 tests
  - The tests of the 8 services above
  - `services/assistant-chat-service.test.ts`
  - `services/assistant-service.test.ts`
  - `services/transaction-service.test.ts`
- Move `update` before `delete` in the `TransferService` interface, in its class, and in the `describe` blocks of its test
- Add a rule for service interfaces to the "Backend Services" section of `docs/constitution.md`

Out of scope:

- `JwtAuthService` in `auth/`, because it is an auth adapter, not a core service
- Mock factories for the 8 new interfaces, because no test uses them yet
- A move of service interfaces to `ports/`
- Changes to method names, signatures, or behavior

## Capabilities

### New Capabilities

None. The change affects internal type names only.

### Modified Capabilities

None. No behavior changes.
The change sets `skip_specs: true`.

## Impact

- **Docs**: `docs/constitution.md` ("Backend Services" section)
- **Services**: the 8 services above and their tests, the 3 tests above, and the method order of `TransferService`
- **Wiring**: `dependencies.ts`
- **Test utilities**: a new `test-utils/services/assistant-chat-service-mocks.ts`
- **Consumers**: no change
  - `graphql/context.ts` and `lambdas/` already import the `XService` names, which become the interfaces
- **GraphQL API, MCP API, frontend code**: no change
- **Production**: no data impact

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. Inbound adapters depend on service contracts, not on implementations
- **Backend Services**: complies. The services keep the same responsibilities and patterns. The new rule extends the "Implementation" list of the section
- **Backend Port Interfaces**: complies. Service interfaces are not ports in `src/ports/`, and the ports do not change
- **Test Strategy**: complies. Service tests stay co-located and use mocked dependencies
- **Code Quality Validation**: complies. The tasks run the full validation pipeline
- No violations
