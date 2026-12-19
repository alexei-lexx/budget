# Design

## Context

See proposal.md - Why.
All paths below are relative to `backend/src/`.

### Current flow

```
Query.transactions
  --> transactionService.findManyPaginated
        --> transactionRepository.findManyByUserIdPaginated
              +-- Query for the page (Limit = first)
              +-- countActiveTransactions: 1 Query with Select COUNT, max 1 MB
```

- `buildQueryParams` in `repositories/dyn-transaction-repository.ts` selects the index, the key condition, and the filter expression
  - With a date filter, it uses `UserDateIndex`, and the key condition holds the date range
  - Without a date filter, it uses `UserCreatedAtSortableIndex`, and the key condition holds only `userId`
  - The account, category, type, and `isArchived` conditions go into `FilterExpression`
- DynamoDB applies the 1 MB limit to the items that it reads, before `FilterExpression`
  - Without a date filter, the count reads the whole transaction partition of the user, also with other filters
- `hasTransactionsForCategory` already follows `LastEvaluatedKey` in a `do ... while` loop with `Select: "COUNT"`
- `Connection<T>` in `types/pagination.ts` is used only by `TransactionConnection`
- `graphql/resolvers/index.ts` types the resolver maps with the generated `Resolvers` type
- The mappers in `codegen.ts` set the parent type of a GraphQL type, for example `Transaction` without `account` and `category`
  - The generated file imports no model types, so a mapper such as `Omit<Transaction, ...>` changes the GraphQL type
  - A type without a mapper gets the mapped types of its fields automatically, for example `TransactionEdge.node`
  - A type with a mapper does not, so the mapper must give the correct types of all fields
- The service port imports `TransactionConnection` and `TransactionFilterInput` from the repository port
- `graphql/resolvers/index.ts` registers each type resolver map by name, for example `Transaction: transactionResolvers.Transaction`
- `getAuthenticatedUser` in `graphql/resolvers/shared.ts` reads the users table on each call, without a cache
  - The account and category DataLoaders each call it on their own
  - No resolver passes `userId` to a field resolver through its parent
- The frontend selects `totalCount` in the `transactions` query on every page

## Goals / Non-Goals

**Goals:**

- Count all transactions that match the filters, on any range size
- Run the count only for a caller that asks for it

**Non-Goals:**

- Cache the count between pages
- Make the count cheaper than a read of all matching items

## Decisions

### 1. A separate count method

The repository gets `countByUserId(userId, filters?)`.
`findManyByUserIdPaginated` stops counting.

Alternatives:

- A `withCount` flag on `findManyByUserIdPaginated`
  - Each caller must know about the flag, and one method gets 2 jobs
- Count the items of a full paginated read
  - It transfers and hydrates all items only to count them

### 2. The repository follows `LastEvaluatedKey`

`countByUserId` builds its query with `buildQueryParams`, so it uses the same index, key condition, and filter as the page query.
It runs `Select: "COUNT"` in a loop, sums `Count`, and stops when `LastEvaluatedKey` is empty.
This is the same loop as `hasTransactionsForCategory`, without the early exit.

`countByUserId` takes positional arguments, the same as `findManyByUserId`.
It goes after the find-many methods, with the other reads.

`countActiveTransactions` has no other caller, so it is removed.

### 3. The service validates the count input

`transactionService.count(userId, filters?)` returns `Result<number, string>`.
It fails when `dateAfter` is later than `dateBefore`, with the same message as `findManyPaginated`.
A private `validateDateOrder({ dateAfter, dateBefore })` returns `Result<void, string>`, and `count` and `findManyPaginated` both call it.

From GraphQL, this check never fails, because `findManyPaginated` fails first and the field resolver does not run.
The check stays, because services validate their own input.

Alternative:

- `validateDateRange` in `services/date-range-policy.ts`
  - It also rejects ranges longer than 365 days, and it requires both dates

### 4. A field resolver for `totalCount`

The `transactions` resolver returns `{ edges, pageInfo, filters }`.
A resolver on `TransactionConnection.totalCount` gets `userId` from `getAuthenticatedUser`, gets `filters` from its parent, and calls `transactionService.count`.
GraphQL runs a field resolver only when the query selects the field.

- The parent carries `filters` because a field resolver does not get the arguments of its parent field
  - The resolver builds the service filters (`Id`, `DateString`) once and passes the same object to `findManyPaginated` and to the parent
- The field resolver gets `userId` from `getAuthenticatedUser`, like the account and category DataLoaders
  - It reads the users table one more time, only when a query selects `totalCount`
- `TransactionConnectionParent` in `graphql/resolvers/transaction-connection-parent.ts` describes the parent: the service connection and `filters`
  - It is built from the service port types of decision 7
- The mapper `TransactionConnection: "../resolvers/transaction-connection-parent#TransactionConnectionParent"` in `codegen.ts` sets it as the parent type
  - The generated type of `Query.transactions` then accepts the parent without `totalCount`
  - The `totalCount` resolver gets a typed parent, without a type assertion
  - The parent type has its own file, because `transaction-resolvers.ts` imports the generated types, and an import back from the generated file makes a circular dependency
- `graphql/resolvers/index.ts` registers `TransactionConnection: transactionResolvers.TransactionConnection`
  - Without it, the default resolver returns `undefined` for `totalCount: Int!`, and every query that selects it fails

Alternatives:

- Read the selection set of the query in the `transactions` resolver and count there
  - This reads the query syntax tree by hand, and GraphQL already does this for field resolvers
- Carry `userId` in the parent
  - It saves one users table read, but no resolver uses this pattern
- A mapper built from the GraphQL type: `Omit<TransactionConnection, 'edges' | 'totalCount'> & { edges: Array<ResolversTypes['TransactionEdge']> }`
  - It must give the `edges` type again by hand, and it does not include `filters`, so the `totalCount` resolver needs a type assertion
- The parent type in `transaction-resolvers.ts`
  - It makes a circular dependency with the generated file, and the depcruise `no-circular` rule fails

### 5. `totalCount` leaves `Connection<T>`

`Connection<T>` keeps only `edges` and `pageInfo`.
`TransactionConnection` and `TransactionFilterInput` stay in the repository port.
The GraphQL `TransactionConnection` type keeps `totalCount`, and the field resolver supplies it.

### 6. A repository test with more than 1 MB of data

No current test proves that a count follows `LastEvaluatedKey`.
The new test writes 30 raw items with an attribute of about 40 KB through the document client, about 1.2 MB in all.
It then checks that `countByUserId` returns the number of written items.
Few large items keep the write time well below the 10 s test timeout.
300 items of 4 KB take about 10 s to write in DynamoDB Local.

- The indexes use the `ALL` projection, so the large attribute is in the index items, and the 1 MB limit applies
- A `COUNT` query does not hydrate the items, so the raw items do not need the full transaction schema
- Each item needs the key attributes of the table and of both indexes, and `isArchived: false`

Alternative:

- Mock the client and return `LastEvaluatedKey` by hand
  - The constitution requires a real database in repository tests

### 7. The service port exposes its own type names

`ports/services/transaction-service.ts` adds 2 aliases:

```ts
export type TransactionServiceConnection = TransactionConnection;
export type TransactionFilterServiceInput = TransactionFilterInput;
```

`findManyPaginated` and `count` use them in the service port and in `services/transaction-service.ts`.
The resolvers and `TransactionConnectionParent` import these types only from the service port.
The dependency direction stays: resolver --> service port --> repository port.
This follows `CreateTrendPresetServiceInput` and `UpdateTransactionServiceInput`, which are service port types built from repository types.

Alternatives:

- The resolver imports the types from the repository port
  - The resolver then depends on a repository port
- Move the types to the service port
  - The repository port then imports from the service port, which is the wrong direction

## Risks / Trade-offs

- [Above 1 MB of range, each page reads the whole range, because the frontend selects `totalCount` on every page] → Accepted. With on-demand pricing the cost is small. A later change can make the frontend select `totalCount` only on the first page
- [Count latency grows with the range, one more `Query` call for each 1 MB] → Accepted. The count now runs in parallel with the account and category loaders, not after the page query
- [The service port aliases and the repository port types have the same shape, so 2 names exist for 1 type] → Accepted. A service type can later become a separate type without a change in its callers
- [DynamoDB Local may not apply the 1 MB limit the same way as AWS] → Before the loop is added, check that a count with 1 `Query` call fails the new test
- [A count failure fails the whole `transactions` query, because `totalCount` is `Int!`] → Same behavior as today
