# Tasks

The change does not change behavior, so it adds no tests.
The existing tests, `npm run typecheck`, and `npm run depcruise` guard the refactor.
The constitution does not require tests for `src/dependencies/`.

All paths are relative to `backend/src/`, except where a path starts with `backend/`.

## 1. Cycle Rule

- [x] 1.1 In `backend/.dependency-cruiser.ts`, change the severity of the `no-circular` rule from `warn` to `error` as design.md decision 4 describes; verify `npm run depcruise` in `backend/` passes

## 2. Split

- [x] 2.1 Move the resolvers from `dependencies/index.ts` into `dependencies/logger.ts`, `dependencies/repositories.ts`, `dependencies/services.ts`, `dependencies/ai.ts`, `dependencies/telegram.ts`, and `dependencies/inbound-adapters.ts` as design.md decisions 1, 3 and 5 describe; keep each factory and code comment unchanged; remove the section comments; import sibling files directly, only from lower layers; remove `dependencies/index.ts`; verify `npm run typecheck` reports errors only in the 11 importers that proposal.md lists
- [x] 2.2 Change the 11 importers to import from the new files, and change `vi.mock("../../dependencies")` in `lambdas/web-handlers/mcp-handler.test.ts` to `vi.mock("../../dependencies/inbound-adapters")`; verify `npm run typecheck` passes, `npm test -- src/lambdas` passes, and `grep -rnE "dependencies(/index)?\"" src` finds no match

## 3. Integration Check

- [x] 3.1 In `backend/`, run `npm test`, `npm run typecheck`, `npm run format`, and `npm run depcruise`; verify all pass and `npm run depcruise` reports no `no-circular` violation
- [x] 3.2 In `backend/`, run `npm run build`; verify the 3 Lambda bundles build without errors

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies. Task 2.1 keeps all wiring in `src/dependencies/`
- **Backend Port Interfaces**: complies. Task 2.1 moves the factories without changes, so the services still get the ports
- **Test Strategy**: complies. The change adds no business logic, so the existing tests are sufficient
- **Code Quality Validation**: complies. Task 1.1 makes `npm run depcruise` fail on import cycles, and task 3.1 runs the full validation pipeline
- No violations
