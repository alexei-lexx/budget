# Tasks

Each task follows a red-green order: write or change the tests first, verify that they fail, then change the code and verify that they pass.

All paths are relative to `backend/src/`.

## 1. Account Service Lookup

- [x] 1.1 Add `findManyWithArchivedByIds({ userId, ids })` that returns `Result<Account[], string>` to `ports/services/account-service.ts`, and add it to `createMockAccountService()` in `test-utils/services/account-service-mocks.ts`; verify `npm run typecheck` fails only because `AccountServiceImpl` does not implement the new method
- [x] 1.2 In `services/account-service.test.ts`, add a `findManyWithArchivedByIds` block after the `findMany` block with tests that the method returns the active and archived accounts from the repository for the given user and IDs, and that a repository error is thrown; follow the `testing` skill; verify the new tests fail
- [x] 1.3 Implement `findManyWithArchivedByIds` in `services/account-service.ts` after `findMany`, as design.md decisions 1 and 3 describe; verify `npm run test:unit -- src/services/account-service.test.ts` passes

## 2. Category Service Lookup

- [x] 2.1 Add `findManyWithArchivedByIds({ userId, ids })` that returns `Result<Category[], string>` to `ports/services/category-service.ts`, and add it to `createMockCategoryService()` in `test-utils/services/category-service-mocks.ts`; verify `npm run typecheck` fails only because `CategoryServiceImpl` does not implement the new method
- [x] 2.2 In `services/category-service.test.ts`, add a `findManyWithArchivedByIds` block after the `findMany` block with tests that the method returns the active and archived categories from the repository for the given user and IDs, and that a repository error is thrown; follow the `testing` skill; verify the new tests fail
- [x] 2.3 Implement `findManyWithArchivedByIds` in `services/category-service.ts` after `findMany`, as design.md decisions 1 and 3 describe; verify `npm run test:unit -- src/services/category-service.test.ts` passes

## 3. GraphQL DataLoaders

- [x] 3.1 In `graphql/dataloaders/account-loader.test.ts` and `graphql/dataloaders/category-loader.test.ts`, replace the mocked repositories with the mocked services that return a success Result, and add a test that the batch load throws a `GraphQLError` with the failure message when the service returns a failure; follow the `testing` skill; verify the tests fail
- [x] 3.2 In `graphql/dataloaders/account-loader.ts` and `graphql/dataloaders/category-loader.ts`, read the data through the services and unwrap the Result as design.md decision 4 describes; verify `npm run test:unit -- src/graphql/dataloaders` passes
- [x] 3.3 In `graphql/create-context.ts`, pass `accountService` and `categoryService` to the loaders, and remove `accountRepository` and `categoryRepository` from `ContextDependencies` and from the GraphQL context factory in `dependencies/index.ts`, as design.md decision 5 describes; verify `npm run typecheck` passes and `grep -rn "ports/repositories" src/graphql` finds no match

## 4. Integration Check

- [ ] 4.1 In `backend/`, run `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise`; verify all pass

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. Tasks 3.2 and 3.3 remove the repository dependency from GraphQL
- **Backend Port Interfaces**: complies. Tasks 1.1 and 2.1 add the methods to the ports before the implementations
- **Result Pattern**: complies. Tasks 1.3 and 2.3 return a Result, and repository errors stay exceptions
- **Authentication & Authorization**: complies. The service methods pass the internal user ID to the repositories
- **Test Strategy**: complies. Service tests with mocked repositories cover the new methods, and the loader tests use mocked services
