# Design

## Context

See proposal.md - Why.

- Each resolver is a lazy singleton made with `createSingleton` or `createAsyncSingleton`
- The resolvers call each other only when they run, so the order of the code in the file does not matter at run time
- Comments already put the resolvers into groups: logging, entrypoints, auth, repositories, CRUD services, report services, providers, AI infrastructure, AI agents, AI services, Telegram
- 11 files outside `dependencies/` import from `dependencies/index.ts`; `lambdas/web-handlers/mcp-handler.test.ts` also mocks the module with `vi.mock`
- `dependencies/index.ts` calls `registerProviderForBundling` at module load, before `createChatModel` can call `initChatModel`
- CI runs `npm run depcruise`; the `no-circular` rule has severity `warn`, so a cycle does not fail CI
- `npm run depcruise` reports no violations today, so `backend/src` has no import cycles

## Goals / Non-Goals

**Goals:**

- Each new file contains one layer of resolvers
- The imports between the new files form a directed acyclic graph
- Each resolver keeps its name, its factory code, and its comments

**Non-Goals:**

- Changes to the factories or to the resolver names
- A dependency-cruiser rule that fixes the order of the layers; the `no-circular` rule is sufficient to prevent cycles
- Changes to `utils/dependency-injection.ts`

## Decisions

### 1. Split by layer

Each file holds one layer.
The table shows the resolvers of each file; "private" means that the file does not export it.

| File                  | Resolvers                                                                                                                                                                                                                                                                                    |
| --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `logger.ts`           | `resolveLogger`                                                                                                                                                                                                                                                                              |
| `repositories.ts`     | `resolveDynDocumentClient` (private), `resolveAtomicWriter`, `resolveAccountRepository`, `resolveCategoryRepository`, `resolveChatMessageRepository`, `resolveTelegramBotRepository`, `resolveTransactionRepository`, `resolveTrendPresetRepository`, `resolveUserRepository`                |
| `services.ts`         | `resolveAccountService`, `resolveCategoryService`, `resolveCurrencyService`, `resolveTransactionService`, `resolveTransferService`, `resolveUserService`, `resolveAggregateTransactionsService`, `resolveByCategoryReportService`, `resolveExpenseTrendService`, `resolveTrendPresetService` |
| `ai.ts`               | `createChatModel`, `resolveChatModel` (private), `resolveAssistantAgent`, `resolveCreateTransactionAgent`, `resolveCreateTransactionFromTextService`, `resolveAssistantService`, `resolveAssistantChatService`                                                                               |
| `telegram.ts`         | `resolveBackgroundJobDispatcher` (private), `resolveTelegramApiClient` (private), `resolveProcessTelegramMessageService`, `resolveTelegramBotService`                                                                                                                                        |
| `inbound-adapters.ts` | `resolveApolloServer`, `resolveGraphQLContextFactory`, `resolveMcpServerFactory`, `resolveJobRouter`, `resolveTelegramWebhook`, `resolveJwtAuthService`                                                                                                                                      |

The imports between the files go only downward:

```
inbound-adapters.ts --> telegram.ts --> ai.ts --> services.ts --> repositories.ts --> logger.ts
```

Some files also skip layers, for example `inbound-adapters.ts` imports `services.ts` and `logger.ts`.
No file imports a file above it.

`resolveJwtAuthService` goes into `inbound-adapters.ts`, because only the GraphQL context uses it.
The two calls to `registerProviderForBundling` go into `ai.ts`, at the top of the module, so they run before `createChatModel` can run.

The name `inbound-adapters.ts` follows the "Inbound Adapters" group in the constitution.
GraphQL, MCP, the job router, and the Telegram webhook let outside callers get access to the core.
`resolveJwtAuthService` supports the GraphQL adapter.

Alternative: the name `entrypoints.ts`.
Rejected, because the Lambda handlers and the scripts are the entry points, and they import this file.

Alternative: split by feature (accounts, transactions, Telegram).
Rejected, because `TransactionService` needs the account and category repositories and the AI services need most services, so the feature files would import each other in cycles.

Alternative: one file for each resolver.
Rejected, because 40 small files are harder to navigate than one large file.

### 2. Flat files, no barrel

The importers import from the new files directly, for example `../dependencies/inbound-adapters`.
Each layer is one flat `.ts` file, not a folder with an `index.ts`.

Alternative: keep `index.ts` as a barrel that re-exports the new files.
Rejected, because each import then hides the layer it uses, and a new file in `dependencies/` could import the barrel and make a cycle.

Alternative: one folder for each layer, such as `repositories/index.ts`.
Rejected, because each folder would hold one file, and many files with the name `index.ts` are hard to find in the editor.
A layer can become a folder later without a change to the import paths.

### 3. Keep the exports as they are

Each resolver that `dependencies/index.ts` exports today stays exported.
Each resolver that is not exported today stays unexported in the only file that uses it.
`resolveTelegramBotRepository` is the only exception: it moves to `repositories.ts` with the other repositories and becomes exported, because `telegram.ts` uses it.

Alternative: put `resolveTelegramBotRepository` into `telegram.ts` to keep it unexported.
Rejected, because all repositories in one file are easier to find.

### 4. Make `no-circular` an error

The `no-circular` rule in `.dependency-cruiser.ts` changes from `warn` to `error` for all of `backend/src`.
CI then fails on a new import cycle.

Alternative: a new rule with severity `error` only for `^src/dependencies/`.
Rejected, because `backend/src` has no cycles today, so the stricter global rule costs nothing.

Alternative: the ESLint rule `import-x/no-cycle`.
Rejected, because dependency-cruiser already checks cycles and runs in CI.

### 5. Remove the section comments

The file names now name the groups, so the section comments are removed.

## Risks / Trade-offs

- [An importer still imports `dependencies` or `dependencies/index`] → `npm run typecheck` fails when the module does not exist
- [`vi.mock` in `mcp-handler.test.ts` mocks the wrong path and the test calls the real resolver] → The task changes the `vi.mock` path together with the import, and the test runs after the change
- [A resolver goes into a file that imports a layer above it] → `npm run depcruise` fails on the cycle
- [The bundle loses the `registerProviderForBundling` side effect] → `ai.ts` defines `createChatModel`, so every caller of `createChatModel` loads the side effect first; `npm run build` bundles the Lambdas

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. The adapters are still wired to ports only in `src/dependencies/`
- **Backend Port Interfaces**: complies. The resolvers still give the ports to the services, not the adapters
- **Vendor Independence**: complies. Only the new files in `src/dependencies/` read environment variables, as `index.ts` did
- **Code Quality Validation**: complies. `npm run depcruise` fails on import cycles
- No violations
