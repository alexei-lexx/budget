# Design

## Context

See proposal.md - Why.

- The 7 services with interfaces use one pattern
  - `export interface XService` and `export class XServiceImpl implements XService` are in the same file
  - The interface lists only the public methods
  - Input and output types stay in the service file, next to the interface
- Consumers import the `XService` name
  - `graphql/context.ts` imports 6 of the 8 services by that name
  - `lambdas/background-job.ts` and `lambdas/web-handlers/telegram-webhook-handler.ts` get services from `dependencies.ts` and do not import the class
  - `ProcessTelegramMessageService` already depends on the `AssistantChatService` interface
- Only `dependencies.ts` and the service tests call `new XService(...)`
- `test-utils/services/` has `createMockXService()` factories that return `Mocked<XService>`
- 2 tests build service mocks by hand
  - `services/process-telegram-message-service.test.ts` uses `{ call: vi.fn() }` for `AssistantChatService`, which has no factory
  - `langchain/tools/create-transaction.test.ts` casts `{ create: vi.fn() }` to `Mocked<TransactionService>`, although `createMockTransactionService` exists
- 4 tests of the existing services declare `let service: XServiceImpl`
  - `account-service.test.ts`, `aggregate-transactions-service.test.ts`, `category-service.test.ts`, `currency-service.test.ts`
- 3 tests of the existing services declare `let service: XService`, which is the interface
  - `assistant-chat-service.test.ts`, `assistant-service.test.ts`, `transaction-service.test.ts`
- The 8 tests of the services without an interface declare `let service: XService`, which is the class
  - After the rename, `XService` is the interface, so the type changes without an edit
- `TransferService` has `delete` before `update`
  - Rule 2 of "Method Ordering" in `docs/code-style.md` puts "update one" before "delete one"
  - The `describe` blocks in `transfer-service.test.ts` follow the same wrong order
- Some public methods use types that the file does not export
  - `CreateTransactionFromTextService.call` uses `CreateTransactionFromTextInput` and `CreateTransactionFromTextOutput`
  - `UserService.updateSettings` uses an inline object type
- The backend `tsconfig.json` does not set `declaration`, so an exported interface can use a type that the file does not export

## Goals / Non-Goals

**Goals:**

- All 15 services in `services/` follow one interface pattern
- Consumers keep their imports
- The constitution states the pattern for new services
- All service tests declare the service under test with the class type

**Non-Goals:**

- Add return types to the resolver functions in `dependencies.ts`
  - The 7 existing resolvers rely on type inference
- Export types that the interfaces use only to make them public

## Decisions

### Keep the `XService` name for the interface

The interface takes the current class name, and the class becomes `XServiceImpl`.
Consumers that import `XService` then get the interface without a change.
The diff stays in the service files, the service tests, and `dependencies.ts`.

Alternative: name the interface `IXService` and keep the class name.
Rejected, because it does not match the 7 existing services, and consumers would have to change their imports.

### Put the interface in the file of the service

This matches the 7 existing services.
The contract and its input and output types stay in one place.

Alternative: put the interfaces in `ports/inbound/`.
Rejected, because the constitution defines ports as the interfaces that services use, not the interfaces that services offer.
The move would also change the 7 existing services and the ports layout.

### Repeat the inline parameter type of `UserService.updateSettings`

The interface repeats the inline object type of the class method.
The class method keeps its signature, so the change stays a rename.
`implements UserService` makes typecheck fail when the 2 copies differ in a way that breaks the contract.

Alternative: move the inline type to a named `UpdateUserSettingsInput` interface.
Rejected by user decision.

### Use the class type for the service under test

All service tests declare the service under test as `XServiceImpl`.
A unit test builds one class and checks its behavior, so the type names that class.
The interface type hides the class and gives no benefit:

- `private` already blocks access to the internals of the class
- `implements XService` already checks the contract

The interface type fits contract tests that run one suite against several implementations.
Each service has only one implementation.
Mocks of dependencies keep their interface types, because the service sees its dependencies only as interfaces.
The constitution rule "Make callers of the service use its interface, not its class" applies to consumers, not to the test of the service.

The 8 tests of the new interfaces and the 3 tests that use the interface type change to `XServiceImpl`.
The 4 tests that use the class type do not change.

Alternative: use the interface type in all service tests.
Rejected, because the test then hides the class that it builds and checks.

### Move `update` before `delete` in `TransferService`

The interface, the class, and the `describe` blocks of the test follow rule 2 of "Method Ordering".
The methods move without changes to their bodies.

Alternative: reorder only the interface.
Rejected, because the interface and the class then have a different method order.

### Constitution rule

In the "Implementation" list of the "Backend Services" section, replace the 2 bullets with these bullets:

```
- Define an interface for the service
- Implement the interface in a class
- Get the dependencies through the constructor, as interfaces
- Make callers of the service use its interface, not its class
```

### Mock factory for `AssistantChatService`

Add `test-utils/services/assistant-chat-service-mocks.ts` with `createMockAssistantChatService(): Mocked<AssistantChatService>`.
It follows `assistant-service-mocks.ts`.

## Risks / Trade-offs

- [The interface and the class have the same public methods twice] → `implements XService` makes typecheck fail when they differ
- [The class can accept a wider parameter type than the interface, such as an extra optional field in `updateSettings`] → Consumers use the interface, so they cannot pass the extra field
- [A new public method in a class without the interface is not visible to consumers] → Consumers fail typecheck when they call it, which shows the missing interface method
- [Factories for the 8 new interfaces do not exist] → Add a factory when the first test needs a mock of that interface

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. Inbound adapters depend on service contracts in the core
- **Backend Services**: complies. The new rule extends the "Implementation" list. Responsibilities and patterns do not change
- **Backend Port Interfaces**: complies. The ports and `src/ports/` do not change
- **Result Pattern**: complies. The interfaces keep the Result return types of the classes
- **Test Strategy**: complies. Service tests stay co-located and use mocked dependencies
- No violations
