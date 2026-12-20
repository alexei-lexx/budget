# Tasks

Each task follows a red-green order: write or change the tests first, verify that they fail, then change the code and verify that they pass.

All paths are relative to `backend/src/`.

## 1. Repository Count

- [x] 1.1 Add `countByUserId(userId, filters?): Promise<number>` to `ports/repositories/transaction-repository.ts` and to `test-utils/repositories/transaction-repository-mocks.ts`; verify `npm run typecheck` fails only in `repositories/dyn-transaction-repository.ts`
- [x] 1.2 In `repositories/dyn-transaction-repository.db.test.ts`, add a `countByUserId` describe block after `findManyByDescription`, with the cases that the `totalCount` assertions in `findManyByUserIdPaginated` cover today: no filters, each filter, `dateAfter` alone, `dateBefore` alone, uncategorized alone, combined filters, filters that match nothing, archived transactions, and transactions of another user; follow the `testing` skill; verify the new tests fail
- [x] 1.3 In the same describe block, add the test from design.md decision 6: write 30 raw items of about 40 KB each (more than 1 MB) through the document client, then check that `countByUserId` returns the number of written items; verify the test fails
- [x] 1.4 Implement `countByUserId` with one `Query` call that uses `buildQueryParams` and `Select: "COUNT"`; verify the tests from 1.2 pass and the test from 1.3 fails, which proves that DynamoDB Local applies the 1 MB limit
- [x] 1.5 Add the `LastEvaluatedKey` loop to `countByUserId`, as in `hasTransactionsForCategory` but without the early exit; verify `npm test -- src/repositories/dyn-transaction-repository.db.test.ts` passes

## 2. Service Count

- [x] 2.1 Add `count(userId, filters?): Promise<Result.Result<number, string>>` to `ports/services/transaction-service.ts` and to `test-utils/services/transaction-service-mocks.ts`; verify `npm run typecheck` fails only in `services/transaction-service.ts`
- [x] 2.2 In `services/transaction-service.test.ts`, add a `count` describe block after `findManyPaginated`: it passes `userId` and `filters` to `countByUserId` and returns the count, and it fails with "Filter dateAfter cannot be later than dateBefore" without a repository call; verify the new tests fail
- [x] 2.3 Implement `count` in `services/transaction-service.ts` after `findManyPaginated`; move the date order check of `findManyPaginated` into a private `validateDateOrder({ dateAfter, dateBefore })` from design.md decision 3, and call it from both; verify `npm test -- src/services/transaction-service.test.ts` passes

## 3. GraphQL Field Resolver and Count Removal

- [x] 3.1 In `graphql/resolvers/transaction-resolvers.ts`, build the service filters once, pass them to `findManyPaginated`, and return `{ ...connection, filters }`, typed with a local parent type; verify `npm run typecheck` passes
- [x] 3.2 Add the `TransactionConnection.totalCount` field resolver that gets `userId` from `getAuthenticatedUser(context)` and `filters` from the parent, calls `context.transactionService.count`, and returns `getOrThrowBadRequest(result)`; register `TransactionConnection: transactionResolvers.TransactionConnection` in `graphql/resolvers/index.ts`; verify `npm run typecheck` passes
- [x] 3.3 In `ports/services/transaction-service.ts`, add the aliases `TransactionServiceConnection` and `TransactionFilterServiceInput` from design.md decision 7, and use them in `findManyPaginated` and `count` in the port and in `services/transaction-service.ts`; remove the repository port imports that become unused; verify `npm run typecheck` passes
- [x] 3.4 Move the parent type to `graphql/resolvers/transaction-connection-parent.ts` as `TransactionConnectionParent`, built from the service port aliases; in `codegen.ts`, map `TransactionConnection` to it, with a comment like the one on the `Transaction` mapper, within the line-length limit, and run `npm run codegen`; in `transaction-resolvers.ts`, type the `totalCount` resolver parent with it, without a type assertion, and import the types only from the service port; verify `npm run typecheck` and `npm run depcruise` pass
- [x] 3.5 Remove the `totalCount` assertions from the `findManyByUserIdPaginated` tests in `repositories/dyn-transaction-repository.db.test.ts` and `totalCount: 0` from the `findManyPaginated` test in `services/transaction-service.test.ts`; then remove `totalCount` from `Connection<T>` in `types/pagination.ts`, and remove the `countActiveTransactions` call and method from `repositories/dyn-transaction-repository.ts`; verify `npm run typecheck` passes and the 2 test files pass

## 4. Integration Check

- [x] 4.1 In the running app, open the Transactions page with and without filters; verify the "X of Y" count shows the number of all matching transactions, and Load More keeps the same total
- [x] 4.2 In `backend/`, run `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise`; verify all pass

## Constitution Compliance

- **Test Strategy**: complies. Repository tests use the real database, service tests use the mocked repository, and the resolver is checked in the running app because resolver tests are optional
- **Backend Hexagonal Architecture**: complies. The field resolver calls only the service, and task 3.4 makes the resolvers import types only from the service port
- **Backend Port Interfaces**: complies. Tasks 1.1 and 2.1 add the methods to the ports before the implementations
- **Result Pattern**: complies. Task 2.3 returns a Result from `count`
- **Input Validation**: complies. Task 2.2 covers the date range check in `count`
- **Soft-Deletion**: complies. Task 1.2 checks that archived transactions are not counted
