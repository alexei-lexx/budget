# Tasks

This change has no code.
Archive applies the spec deltas to `openspec/specs/`.

## 1. Purpose of the Transactions Spec

- [x] 1.1 In the Purpose of `openspec/specs/transactions/spec.md`, remove "AI-assisted category inference" and add a sentence that the Transaction from Text domain covers the rules that turn text into a transaction; verify `git diff openspec/specs` shows only the Purpose paragraph

## 2. Integration Check

- [x] 2.1 Compare each scenario of the 10 removed requirements with the deltas; verify each one is in `transaction-from-text`, in a replacement requirement, or in design.md decision 4
- [x] 2.2 Run `npx prettier --write openspec/` and `openspec validate extract-transaction-from-text-spec`; verify the change is valid

## Workflow follow-up

- Archive the change
- Verify that `openspec list --specs` shows 8 requirements for `transaction-from-text`, 28 for `transactions`, and 19 for `assistant`

## Constitution Compliance

- **Test Strategy**: not applicable, because no behavior changes
- **Code Quality Validation**: not applicable, because no code changes
- No violations
