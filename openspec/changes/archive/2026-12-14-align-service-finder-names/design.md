# Design

## Context

See proposal.md - Why.

- Some services declare an interface next to the class, such as `AccountService`, `CategoryService`, `TransactionService`, and `CurrencyService`
  - A rename changes the interface and the class
- `test-utils/services/` has mocks for the account, category, and transaction services
  - The mocks use the method names as keys
- Repositories have methods with the same names as some old service methods, such as `findOneConnectedByUserId`
  - These repository methods keep their names
- `TransferService.getTransfer` calls the private `fetchValidatedTransfer`, which returns `undefined` when no transfer exists
  - `updateTransfer` also calls `fetchValidatedTransfer` and fails with `TRANSFER_NOT_FOUND_ERROR` on `undefined`
- The GraphQL `transfer` resolver returns `undefined` when the service returns no transfer, so GraphQL sends `null`
- The only caller of the `transfer` query is the frontend `Transactions` view
  - The view loads a transfer by the `transferId` of a transaction that the list already shows
  - The view shows a "not found" message when it gets no transfer, after a `null` result or an error

## Goals / Non-Goals

**Goals:**

- Every service finder follows the finder prefixes in `docs/code-style.md`
- Service and repository method names follow the same pattern
- The `get` rule agrees with the Result pattern

**Non-Goals:**

- Change the order of the methods in the service classes
  - `TransactionService` has reads after writes, which the method ordering rule does not allow
  - This change renames methods in place to keep the diff small
- Rename `delete` methods to `archive`, although they archive entities
  - That rename changes the meaning of the names, not only the style
- Change the nullability of the GraphQL `transfer` query

## Decisions

### Change the general `get` rule, not add a rule for services

New text of the `get` bullet:

```
- `get` — returns one instance, or fails explicitly if not found (throws an error or returns a failure result)
  - Use when absence is a program error
```

A failure result is another way to report the same error.
One general rule covers repositories, services, and other code.

Alternative: add a separate `get` rule for services.
Rejected, because 2 rules for one prefix are harder to remember.

### Drop the entity name from service method names

A domain entity service represents one entity, so the class name already names the entity.
Callers use a named field, such as `context.accountService`, so each call site shows the entity.
The repositories already use short names, such as `create` and `findOneById`.

Nouns that are not the entity of the class stay in the name, such as `getSettings`, `searchDescriptions`, and `computeSupportedCurrencies`.

Alternative: keep the entity name, as in `findManyAccountsByUserId`.
Rejected, because the name repeats the class name and does not match the repositories.
Its advantage is a simpler text search for one operation, which "find all references" in the editor replaces.

The change adds no code style rule for this, by user decision.

### Drop `ByUserId` from service method names

In services, `userId` identifies the caller and is an argument of almost every method, writes included.
In repositories, `userId` is part of the database query, so `findManyByUserId` stays there.

`ById` stays, as in `getById`, because the ID is the lookup key of the method.

### Use `findManyPaginated` for the transaction list

The method returns a connection, not an array.
The `findMany` prefix returns an array or an array-like object, so the connection fits the prefix.
The suffix shows that the method returns one page.

New text of the `findMany` bullet:

```
- `findMany` — returns an array or an array-like object (empty if nothing matches)
```

### Make `TransferService.getById` fail when the transfer does not exist

Callers load a transfer by an ID from an existing transaction, so a missing transfer is an error.
`getById` returns `Result.fail(TRANSFER_NOT_FOUND_ERROR)` when it finds no transactions.
The body of the private `fetchValidatedTransfer` moves into `getById`, because `getById` only called it.
`update` and `delete` call `getById` and need no separate checks for a missing transfer or a missing pair.
`delete` gets the stricter checks of `getById`, and its "missing pair" error becomes the error of `getById`.
The `transfer` resolver loses its `undefined` branch, and `getOrThrowBadRequest` turns the failure into a GraphQL error.

Alternative: rename to `findOneById` and return `null`.
Rejected, because the name would say that a missing transfer is a normal result.

### Name the calculated reads by what they do

- `computePatterns` and `computeSupportedCurrencies` build values from stored data
- `searchDescriptions` takes a search text and returns matching descriptions

The finder rule covers only finders, so these names need no rule change.

## Risks / Trade-offs

- [A caller keeps an old name] → TypeScript reports each old name as an error, and the typecheck runs in the validation pipeline
- [A mock keeps an old key] → A test that uses the mock fails, or the typecheck reports it if the mock is typed
- [A text search misses an old name in a string, such as a test name] → A final search for each old service method name must show no result outside `openspec/` and the repositories
- [Short names, such as `create`, are hard to find with a text search] → Use "find all references" in the editor
- [The frontend shows 2 error messages for a missing transfer: the backend error and the "not found" message] → The case happens only after a concurrent delete or with broken data, so the change accepts it
