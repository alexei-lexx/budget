# Tasks

Each task follows a red-green order: write or change the tests first, verify that they fail, then change the code and verify that they pass.

All paths are relative to `backend/src/`.

## 1. Service Lookups

- [x] 1.1 Add `getByEmail(email)` and `getByMcpToken(token)` that return `Result<User, string>` to `ports/services/user-service.ts`, and create `test-utils/services/user-service-mocks.ts` with `createMockUserService()`; verify `npm run typecheck` fails only because `UserServiceImpl` does not implement the new methods
- [x] 1.2 In `services/user-service.test.ts`, add tests for `getByEmail` (returns user, fails when email is empty without repository read, fails when no user matches, fails when repository throws) and `getByMcpToken` (returns user, fails when token is empty without repository read, fails when no user matches, fails when repository throws); follow the `testing` skill; verify the new tests fail
- [x] 1.3 Implement `getByEmail` and `getByMcpToken` in `services/user-service.ts` as design.md decisions 1 and 2 describe; verify `npm test -- src/services/user-service.test.ts` passes

## 2. GraphQL

- [x] 2.1 In `graphql/resolvers/transaction-resolvers.test.ts`, replace the mocked `UserRepository` with the mocked `UserService`; verify the tests fail
- [x] 2.2 In `graphql/resolvers/shared.ts`, find the user with `userService.getByEmail` as design.md decision 3 describes, and remove `userRepository` from `graphql/context.ts` and from the GraphQL context in `dependencies/index.ts`; verify `npm test -- src/graphql` passes and `grep -rn "user-repository" src/graphql` finds no match

## 3. MCP Server

- [x] 3.1 In `mcp/server.test.ts`, replace the mocked `UserRepository` with the mocked `UserService`; verify the tests fail
- [x] 3.2 In `mcp/server.ts`, find the user with `userService.getByMcpToken` as design.md decisions 2 and 3 describe, replace `userRepository` with `userService` in the server dependencies and in `dependencies/index.ts`, and remove `mcp/auth.ts` and `mcp/auth.test.ts`; verify `npm test -- src/mcp` passes and `grep -rn "user-repository" src/mcp` finds no match

## 4. Integration Check

- [x] 4.1 In `backend/`, run `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise`; verify all pass

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. Tasks 2.2 and 3.2 remove the repository dependency from GraphQL and MCP
- **Backend Port Interfaces**: complies. Task 1.1 adds the methods to the port before the implementation
- **Result Pattern**: complies. Task 1.3 returns a Result from both methods
- **Input Validation**: complies. Task 1.3 checks the token before the database read
- **Test Strategy**: complies. Service tests with the mocked repository cover the new methods
