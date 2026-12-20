# Design

## Context

See proposal.md - Why.

- GraphQL `getAuthenticatedUser` reads the user by the email from the JWT and throws a plain `GraphQLError` when no user is found
- The MCP server gets the token from the request, possibly `null`, and returns no server when no user is found, so the endpoint answers 401
- `UserService` has no read that only finds a user: `findOrCreateByEmail` also creates one

## Goals / Non-Goals

**Goals:**

- Inbound adapters find the calling user only through `UserService`
- The GraphQL and MCP responses do not change

**Non-Goals:**

- Changes to how the JWT or the MCP token is read from the request

## Decisions

### 1. Lookups fail when no user is found

The new service methods return a failure when no user matches.
They also fail on an empty email or token before they read the database, because services validate their input.
Each adapter converts the failure to its own response.

Alternative: return `User | null` in a Result.
Rejected, because each adapter would then check two different "not found" signals.

### 2. The MCP adapter handles a missing token

The service method accepts a `string` and fails on an empty token before it reads the database.
The MCP server returns no server when the request has no token, without a call to the service.

Alternative: the service accepts `string | null`.
Rejected, because a missing header is a transport detail of the MCP endpoint.

### 3. Adapters keep their error responses

GraphQL throws a plain `GraphQLError` with the failure message, not `BadRequestGraphQLError`.
An unknown user after a valid JWT is not a client input error, and the error code must not change.

The MCP server returns no server on every failure, so the endpoint still answers 401.

### 4. Remove `mcp/auth.ts`

After the change, `authenticateMcpToken` would only forward one call to the service.
The MCP server calls the service directly.

Alternative: keep `authenticateMcpToken` as a wrapper around the service.
Rejected, because a wrapper with one caller and no logic adds a file and a test without value.

## Risks / Trade-offs

- [The GraphQL error message now comes from the service] → The service tests assert the failure message

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. GraphQL and MCP call only `UserService`
- **Backend Port Interfaces**: complies. The adapters depend on the `UserService` port
- **Result Pattern**: complies. The new service methods return a Result
- **Input Validation**: complies. The service checks the token before it reads the database
- **Authentication & Authorization**: complies. GraphQL finds the user by the email from the JWT, and MCP by the token
- No violations
