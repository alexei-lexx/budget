# Proposal

## Why

The GraphQL DataLoaders for accounts and categories read data through `AccountRepository` and `CategoryRepository`.
The constitution says that inbound adapters call only services.

## What Changes

- `AccountService`: add a lookup of accounts by IDs that includes archived accounts
- `CategoryService`: add a lookup of categories by IDs that includes archived categories
- GraphQL: the account and category DataLoaders read data through the services
- GraphQL: remove `accountRepository` and `categoryRepository` from the GraphQL context dependencies

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
The behavior that the `transactions` spec describes does not change, so the change sets `skip_specs: true`.

## Impact

- **Backend ports**: `ports/services/account-service.ts`, `ports/services/category-service.ts`
- **Backend services**: `services/account-service.ts`, `services/category-service.ts` and their tests
- **Backend GraphQL**: `graphql/dataloaders/account-loader.ts`, `graphql/dataloaders/category-loader.ts` and their tests, `graphql/create-context.ts`
- **Backend dependencies**: `dependencies/index.ts`
- **Backend test utils**: `test-utils/services/account-service-mocks.ts`, `test-utils/services/category-service-mocks.ts`
- **GraphQL API**: no change
- **Database access**: no change, the services use the same repository methods
- **Frontend**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The change removes the 2 places where GraphQL calls a repository
- **Backend Port Interfaces**: complies. The DataLoaders use the `AccountService` and `CategoryService` ports
- **Result Pattern**: complies. The new service methods return a Result
- **Authentication & Authorization**: complies. The lookups stay scoped to the internal user ID
- **Test Strategy**: complies. Service tests cover the new methods
- No violations
