# Design

## Context

See proposal.md - Why.

- Each of the 15 service files holds `export interface XService` and `export class XServiceImpl implements XService`
- Some interfaces use types that the file does not export
  - `AggregateTransactionsService` uses `AggregateTransactionsItem` through `AggregateTransactionsOutput`
  - `AssistantChatService` uses `AssistantChatData` and `AssistantChatError` through `AssistantChatOutput`
  - `AssistantService` uses `AssistantOutput`
  - `ByCategoryReportService` uses `ReportType`
  - `CreateTransactionFromTextService` uses `CreateTransactionFromTextInput` and `CreateTransactionFromTextOutput`
  - `ExpenseTrendService` uses `TrendPeriodUnit` through `ExpenseTrendInput`
- The backend `tsconfig.json` does not set `declaration`, so an exported interface can use a type that its file does not export
- Some service files export constants
  - `AGGREGATE_GROUP_BY` is the list of allowed `groupBy` values; `mcp/tools/aggregate-transactions.ts` and `langchain/tools/aggregate-transactions.ts` build a `z.enum` from it
  - The `transaction-service.ts` constants are used only by `TransactionServiceImpl`, `UserServiceImpl`, and service tests
- 4 services use the interface of another service
  - `AssistantChatServiceImpl` uses `AssistantService`
  - `CreateTransactionFromTextServiceImpl` uses `TransactionService`
  - `ProcessTelegramMessageServiceImpl` uses `AssistantChatService`
  - `UserServiceImpl` uses only the constants of `transaction-service.ts`
- Consumers outside `services/`
  - `graphql/context.ts` imports 12 interfaces
  - 26 files in `mcp/tools/`, 1 file in `mcp/`, 17 files in `langchain/tools/`, and 3 files in `langchain/agents/`
  - 8 mocks and fakes in `test-utils/services/`
- `ports/` has 3 folders after #840: `agents/`, `providers/`, `repositories/`
- `ports/agents/agent.ts` already holds a runtime constant, `CREATE_TRANSACTION_TOOL_NAME`
- No dependency-cruiser rule refers to `ports/` or `services/`

## Goals / Non-Goals

**Goals:**

- A consumer of a service imports only from `ports/services/`
- A service file holds only the implementation
- `ports/` does not import from `services/`

**Non-Goals:**

- Change any type, name, or signature
- Remove types that have only one user

## Decisions

### One port file for each service, named like the service file

`services/account-service.ts` gets `ports/services/account-service.ts`.
The port file and the service file have the same name, as `ports/repositories/account-repository.ts` and `repositories/dyn-account-repository.ts` share the base name.
This matches the "one per file" rule for ports.

Alternative: one `ports/services/index.ts` for all interfaces.
Rejected, because it breaks the "one per file" rule.

### Name the folder `services`

The folders in `ports/` are named after the role that implements the ports: repositories, providers, agents.
Services implement these ports, so the folder is `services/`.

Alternative: `ports/inbound/`.
Rejected, because it names the direction, which no other folder in `ports/` does.

### Move every type that a port method uses

The port file holds the interface and all the types in its method signatures, also the types that are not exported today.
A type that stays in `services/` would make `ports/` import from `services/`, while `services/` imports from `ports/`.
The moved types become exported, because `XServiceImpl` now imports them from another file.

Alternative: move only the interface and keep the types in the service file.
Rejected, because it makes an import cycle between `ports/` and `services/`.

### Move `AGGREGATE_GROUP_BY` with its type

`AggregateGroupBy` is derived from `AGGREGATE_GROUP_BY`, and two inbound adapters use the constant.
The constant is part of the input contract, so it moves to the port file.
`ports/agents/agent.ts` sets the precedent for a constant in a port.

Alternative: move the constant to `models/` or `types/`.
Rejected, because only this port uses it.

### Keep internal constants in the service files

The `transaction-service.ts` constants and the private constants of other services are not used by inbound adapters.
They stay next to the implementation.

### Keep the `test-utils/services/` paths

The mocks and fakes keep their file names and change only their imports.
`test-utils/services/` already matches `ports/services/`.

### No re-exports from the service files

The service files do not re-export the moved names.
A re-export would keep two import paths for one name.
The TypeScript compiler finds every import that is not changed.

### Constitution wording

Widen the existing rules, do not add a section.

- "Backend Hexagonal Architecture", "Ports" entry: add the service ports
- "Backend Port Interfaces": shorten the rule so that it covers all ports and all callers

Alternative: split the ports into outbound ports and service ports in the constitution.
Rejected, because one definition with two kinds of use is enough.

## Risks / Trade-offs

- [A consumer still imports an interface from `services/`] → `npm run typecheck` fails for every moved name that is still imported from the old file
- [An inbound adapter imports an `XServiceImpl` class later] → No tool stops it; the folder layout and the constitution are the only guards
- [A port file imports from `services/`] → `npm run depcruise` reports the cycle
- [Large diff] → All changes are moves of code and changes of import paths; behavior does not change

## Migration Plan

No migration. The change affects only source layout and import paths.
Rollback: revert the commit.

## Constitution Compliance

- **Backend Hexagonal Architecture**: needs a change. The "Ports" entry widens to the interfaces that services offer to inbound adapters
- **Backend Port Interfaces**: needs a change. The rule widens to the service ports
- **Result Pattern**: complies. The interfaces keep their Result return types
- **Test Strategy**: complies. Service tests stay co-located and use mocked dependencies
- **Code Quality Validation**: complies. The tasks run the full validation pipeline
- No violations after the constitution change
