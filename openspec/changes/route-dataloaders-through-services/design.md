# Design

## Context

See proposal.md - Why.

- `batchLoadAccounts` and `batchLoadCategories` call `findManyWithArchivedByIds({ ids, userId })` on the repository ports
- The loaders remove duplicate IDs, keep the input order, and return a stub named "Unknown" for each missing ID
- `TransactionService` and `TransferService` also call the repository method, so the repository method stays
- `AccountService` and `CategoryService` have no lookup by IDs

## Goals / Non-Goals

**Goals:**

- The DataLoaders read accounts and categories only through `AccountService` and `CategoryService`
- The GraphQL responses and the database reads do not change

**Non-Goals:**

- The DynamoDB limit of 100 keys for each batch read and the `UnprocessedKeys` handling in the repositories
- Changes to the "Unknown" stub or to the logs of the loaders

## Decisions

### 1. Add a lookup by IDs to each service

`AccountService` and `CategoryService` get `findManyWithArchivedByIds({ userId, ids })`.
Each method calls the repository method with the same name and returns its result without changes.

Alternative: the loaders call `findMany(userId, "ALL")` and filter by ID.
Rejected, because each request then reads all the accounts or categories of the user instead of only the IDs it needs.

Alternative: `TransactionService` returns transactions with their account and category.
Rejected, because it changes the resolver contract and is a larger refactor.

### 2. Keep the repository naming convention

The name includes `WithArchived`, as in the repositories.
In this codebase, a name such as `findManyByUserId` returns only active items.
The loaders need archived items, because old transactions still show their account and category.

### 3. Return a Result that always succeeds

The constitution requires a Result from each public service method.
The methods have no validation and no business rule, so they always return a success.
An empty ID list returns an empty list.
The repository scopes the read to the user, because each key includes the user ID.
Database errors stay exceptions, as the constitution requires.

Alternative: return `Promise<Account[]>` without a Result.
Rejected, because it breaks the Result Pattern rule.

### 4. The loaders throw a plain `GraphQLError` on a failure

The loaders unwrap the Result with `unwrapResultOrThrowAs(result, GraphQLError)`.
The IDs come from stored transactions, not from client input, so `BadRequestGraphQLError` does not apply.
Today no failure is possible, but a future business rule in the service then still fails the field.

### 5. The context factory gets services instead of repositories

`createContext` already receives `accountService` and `categoryService` in its dependencies.
It passes them to `createAccountLoader` and `createCategoryLoader`.
`accountRepository` and `categoryRepository` go out of `ContextDependencies` and out of `dependencies/index.ts`.

## Risks / Trade-offs

- [A future validation in the service can fail a whole batch] → Decision 4 converts the failure to a GraphQL error for each field in the batch, as a repository error does today

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. GraphQL calls only `AccountService` and `CategoryService`
- **Backend Port Interfaces**: complies. The loaders depend on the service ports
- **Result Pattern**: complies. The new service methods return a Result, and database errors stay exceptions
- **Input Validation**: complies. The input needs no business validation, and the repository checks the operational requirements
- **Authentication & Authorization**: complies. The lookups use the internal user ID
- No violations
