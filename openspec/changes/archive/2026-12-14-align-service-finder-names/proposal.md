# Proposal

## Why

`docs/code-style.md` sets finder method prefixes: `findOne`, `findMany`, and `get`.
The repositories follow these prefixes.
Most service methods do not follow them.
For example, `AccountService.getAccountsByUser` returns a list, and `TransferService.getTransfer` returns `undefined` when the transfer does not exist.

The `get` rule also has a gap.
The rule says that `get` throws if the item is not found.
Services must not throw for known failures, because the constitution requires the Result pattern.
`TransactionService.getTransactionById` returns a failure result instead, which the current rule does not allow.

Service method names also repeat the entity name of the class, as in `accountService.createAccount`.
The repositories do not repeat it, as in `accountRepository.create`.

## What Changes

- Change the `get` rule in `docs/code-style.md`
  - `get` returns one instance, or fails explicitly if not found
  - The failure is a thrown error or a failure result
- Change the `findMany` rule in `docs/code-style.md`
  - `findMany` returns an array or an array-like object
- Rename the methods of the domain entity services
  - Finders use the finder prefixes
  - Method names do not repeat the entity name of the class
  - Method names do not include `ByUserId`, because `userId` identifies the caller in every service method
  - Methods that calculate values from stored data use the `compute` or `search` prefix
- Make `TransferService.getById` return a failure result when the transfer does not exist
  - Before the change, `getTransfer` returned a success result with `undefined`
  - The GraphQL `transfer` query returns an error instead of `null` for a missing transfer
  - The frontend already shows a "not found" message in both cases

Renamed methods:

| Service            | Current                   | New                        |
| ------------------ | ------------------------- | -------------------------- |
| AccountService     | getAccountsByUser         | findMany                   |
|                    | createAccount             | create                     |
|                    | updateAccount             | update                     |
|                    | deleteAccount             | delete                     |
| CategoryService    | getCategoriesByUser       | findMany                   |
|                    | createCategory            | create                     |
|                    | updateCategory            | update                     |
|                    | deleteCategory            | delete                     |
| TrendPresetService | getTrendPresetsByUser     | findMany                   |
|                    | createTrendPreset         | create                     |
|                    | deleteTrendPreset         | delete                     |
| TransactionService | getTransactionById        | getById                    |
|                    | getTransactionsByUser     | findManyPaginated          |
|                    | getTransactionPatterns    | computePatterns            |
|                    | getDescriptionSuggestions | searchDescriptions         |
|                    | createTransaction         | create                     |
|                    | createCompoundTransaction | createCompound             |
|                    | updateTransaction         | update                     |
|                    | deleteTransaction         | delete                     |
| TransferService    | getTransfer               | getById                    |
|                    | createTransfer            | create                     |
|                    | updateTransfer            | update                     |
|                    | deleteTransfer            | delete                     |
| UserService        | ensureUser                | findOrCreateByEmail        |
|                    | getUsers                  | findMany                   |
| CurrencyService    | getSupportedCurrencies    | computeSupportedCurrencies |
| TelegramBotService | findOneConnectedByUserId  | findOneConnected           |

Unchanged names:

- `UserService.getSettings`, `UserService.updateSettings`, and `UserService.regenerateMcpToken`, because settings and tokens are not the `User` entity
- `TelegramBotService.test`, `connect`, `disconnect`, and `acceptMessage`
- The `call` method of single-purpose services

Out of scope:

- A code style rule for entity names in method names
- Method order in service classes
- Method names in repositories, providers, and other layers
- GraphQL, MCP, and LangChain tool names
- The nullability of the GraphQL `transfer` query

## Capabilities

### New Capabilities

None. The change affects internal method names and a code style rule.

### Modified Capabilities

None. No spec describes a missing transfer.
The change sets `skip_specs: true`.

## Impact

- **Docs**: `docs/code-style.md` (the `get` and `findMany` rules)
- **Services**: account, category, trend preset, transaction, transfer, user, currency, and Telegram bot services, and their tests
- **Callers**
  - GraphQL resolvers
  - MCP tools and LangChain tools
  - `scripts/seed-data.ts`
- **Test utilities**: service mocks in `test-utils/services/`
- **GraphQL API**: the `transfer` query returns an error instead of `null` for a missing transfer
  - The schema does not change
- **MCP API, frontend code**: no change
- **Production**: no data impact

## Constitution Compliance

- **Backend Services**: complies. The services keep the same responsibilities and patterns
- **Result Pattern**: complies. The changed `get` rule allows a failure result, so the rule agrees with the Result pattern
- **Backend GraphQL API**: complies. The schema does not change. The `transfer` query reports a missing transfer as an error
- **Test Strategy**: complies. The service tests keep their coverage under the new names
- **Code Quality Validation**: complies. The tasks run the full validation pipeline
- No violations
