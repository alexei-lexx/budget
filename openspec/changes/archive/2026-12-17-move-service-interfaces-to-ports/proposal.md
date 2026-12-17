# Proposal

## Why

Each of the 15 services keeps its `XService` interface and its `XServiceImpl` class in one file in `services/`.
Inbound adapters, other services, and test mocks import the interface from that file, which also holds the implementation.
`ports/` holds the contracts that services use, but not the contracts that services offer.
After the grouping of ports in #840, `ports/` can hold all contracts between the core and the adapters in one place.

The archived change `add-service-interfaces` rejected a move to `ports/inbound/`, because the constitution defined ports as the interfaces that services use.
This change widens that definition and reverses the decision.

## What Changes

- Add 15 port files in `backend/src/ports/services/`, one for each service
  - Each file holds the `XService` interface and every type that its methods use
  - `ports/services/aggregate-transactions-service.ts` also holds the `AGGREGATE_GROUP_BY` constant, because the MCP and LangChain tools use it to build their input schemas
- Export the types that the interfaces use but the service files do not export today
- Keep only the `XServiceImpl` class and its internal constants and helpers in each service file
- Change the imports of all consumers of the interfaces and their types to `ports/services/`
  - Inbound adapters in `graphql/`, `mcp/`, and `langchain/`
  - Services that use other services
  - Mocks and fakes in `test-utils/services/`
  - Service tests
- Change `docs/constitution.md`
  - The ports also hold the interfaces that services offer to inbound adapters
  - The interface of a service lives in `src/ports/services/`

Out of scope:

- A dependency-cruiser rule that stops inbound adapters from importing `services/`
- A path alias for `ports/`
- Constants that only the services use, such as `MIN_SEARCH_TEXT_LENGTH` and the transaction pattern limits
- `date-range-policy.ts` and `user-facing-error.ts`, because they are not services
- Changes to names, method signatures, or behavior

## Capabilities

### New Capabilities

None. The change moves code only.

### Modified Capabilities

None. No behavior changes.
The change sets `skip_specs: true`.

## Impact

- **Docs**: `docs/constitution.md` ("Backend Hexagonal Architecture" and "Backend Port Interfaces" sections)
- **Ports**: 15 new files in `backend/src/ports/services/`
- **Services**: the 15 service files and their tests
- **Consumers**: about 60 files in `graphql/`, `mcp/`, `langchain/`, and `test-utils/services/` change their imports
- **GraphQL API, MCP API, frontend code**: no change
- **Production**: no data impact

## Constitution Compliance

- **Backend Hexagonal Architecture**: needs a change. The "Ports" entry defines ports as the interfaces that services use. The change widens it to the interfaces that services offer
- **Backend Port Interfaces**: needs a change. The rule names only the ports at the boundary with infrastructure. The change makes it cover all ports and all callers
- **Test Strategy**: complies. Service tests stay co-located and use mocked dependencies
- **Code Quality Validation**: complies. The tasks run the full validation pipeline
- No violations after the constitution change
