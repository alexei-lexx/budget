# Proposal

Issue: [#835](https://github.com/alexei-lexx/budget/issues/835) - transaction total count too low for users with many transactions

> The total (Y) in the "X of Y" count on the Transactions page is lower than the real number of transactions.
> `countActiveTransactions` runs one `Query` with `Select: "COUNT"` and does not follow `LastEvaluatedKey`.
> DynamoDB evaluates at most 1 MB per `Query` call, so the count covers only the first 1 MB.

## Why

`findManyByUserIdPaginated` in `backend/src/repositories/dyn-transaction-repository.ts` always runs a second query, `countActiveTransactions`, for `totalCount`.
This causes 2 problems.

**1. The count is too low on large ranges.**
The count query reads at most 1 MB.
On a range over 1 MB, `totalCount` is too low, so the "X of Y" count on the Transactions page is wrong.

**2. Every caller pays for the count.**
A DynamoDB COUNT costs the same as a read of all matching items.
Each caller of `findManyByUserIdPaginated` pays for it, also a caller that does not need the count.

This is change A of two.
Change B (`paginate-agent-get-transactions`) uses the paginated read without the count, so it depends on this change.

## What Changes

- Repository: add `countByUserId(userId, filters?)`
  - It follows `LastEvaluatedKey` and sums `Count`, like `hasTransactionsForCategory`
- Repository: `findManyByUserIdPaginated` stops counting
- Repository: remove `countActiveTransactions`
- Service: add `count(userId, filters?)` that returns `Result<number, string>`
  - It checks that `dateAfter` is not later than `dateBefore`, the same as `findManyPaginated`
- Service: `findManyPaginated` returns only `edges` and `pageInfo`
- Service port: add the aliases `TransactionServiceConnection` and `TransactionFilterServiceInput` for the repository port types
  - `findManyPaginated` and `count` use them, so callers of the service do not import the repository port
- Types: remove `totalCount` from `Connection<T>` in `backend/src/types/pagination.ts`
- GraphQL: the schema does not change, `TransactionConnection.totalCount` stays
- GraphQL: a field resolver on `TransactionConnection.totalCount` calls `transactionService.count`
  - The count runs only when a query selects `totalCount`
- GraphQL: a codegen mapper maps `TransactionConnection` to the parent type that the `transactions` resolver returns

Out of scope:

- The frontend selects `totalCount` only on the first page
- The `get_transactions` agent tools (change B)

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `transactions`: the "Transaction Pagination" requirement gets a scenario for the total in the "X of Y" count

## Impact

- **Backend repositories**: `dyn-transaction-repository.ts` and its `.db.test.ts`
- **Backend ports**: `ports/repositories/transaction-repository.ts`, `ports/services/transaction-service.ts`
- **Backend services**: `transaction-service.ts` and its test
- **Backend types**: `types/pagination.ts`
- **Backend GraphQL**: `graphql/resolvers/transaction-resolvers.ts`, a new `graphql/resolvers/transaction-connection-parent.ts`, `graphql/resolvers/index.ts`, `codegen.ts`, and the generated `graphql/__generated__/resolvers-types.ts`
- **Backend test utils**: the repository and service mocks
- **GraphQL API**: the schema does not change, `totalCount` is correct on all ranges
- **Database cost**:
  - Up to 1 MB of matching range, the cost is the same
  - Above 1 MB, each page reads the whole range, because the frontend selects `totalCount` on every page
  - Without a date filter, the range is all transactions of the user
- **Frontend**: no change
- **Production data**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The resolver calls only the service and imports types only from the service port, and the service calls only the repository port
- **Backend Port Interfaces**: complies. The new methods are added to the ports first
- **Result Pattern**: complies. `count` returns a Result
- **Input Validation**: complies. `count` checks its own date range
- **Vendor Independence**: complies. A filtered count is a common database operation
- **Schema-Driven Development**: complies. The schema does not change
- **Soft-Deletion**: complies. The count includes only active transactions
- **Test Strategy**: complies. Repository and service tests cover the new methods
- No violations
