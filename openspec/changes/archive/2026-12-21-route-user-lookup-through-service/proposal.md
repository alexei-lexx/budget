# Proposal

## Why

The GraphQL API and the MCP server find the calling user through `UserRepository`.
The constitution says that inbound adapters call only services.

## What Changes

- `UserService`: add a lookup of a user by email
- `UserService`: add a lookup of a user by MCP access token
- GraphQL: find the authenticated user through `UserService`
- GraphQL: remove `userRepository` from the GraphQL context
- MCP server: find the user of the token through `UserService`
- MCP server: remove `userRepository` from the server dependencies
- MCP server: remove `mcp/auth.ts` and its test
- `UserService`: put the methods in the order that `docs/code-style.md` defines

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
The behavior that the `auth` and `mcp-server` specs describe does not change, so the change sets `skip_specs: true`.

## Impact

- **Backend ports**: `ports/services/user-service.ts`
- **Backend services**: `services/user-service.ts` and its test
- **Backend GraphQL**: `graphql/context.ts`, `graphql/resolvers/shared.ts`, `graphql/resolvers/transaction-resolvers.test.ts`
- **Backend MCP**: `mcp/server.ts` and its test, `mcp/auth.ts` and its test (removed)
- **Backend dependencies**: `dependencies/index.ts`
- **Backend test utils**: a new `UserService` mock
- **GraphQL API**: no change
- **MCP API**: no change
- **Frontend**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The change removes the 2 places where inbound adapters call a repository
- **Backend Port Interfaces**: complies. The adapters use the `UserService` port
- **Result Pattern**: complies. The new service methods return a Result
- **Authentication & Authorization**: complies. GraphQL still finds the user by the email from the JWT
- **Test Strategy**: complies. Service tests cover the new methods
- No violations
