# Proposal

## Why

The `transactions` spec has 33 requirements and covers too many topics.
The rules that turn text into a transaction are in both the `transactions` spec and the `assistant` spec, but one agent implements them for both pages.
The copies already differ: the amount breakdown, the category history, and the colon amount rules are only in `transactions`.

## What Changes

- Add the `transaction-from-text` spec with all rules that turn text into a transaction
- Remove these rules from the `transactions` and `assistant` specs
- Add one reference to the new spec in `transactions` and one in `assistant`
- Keep the page behavior in the page specs: text input, mic, abort, focus, error display, and answers
- Update the Purpose of the `transactions` spec

The change moves requirements between specs.
The application behavior stays the same.

### Non-Goals

- No shared spec for the input UI: the text input, mic, abort, and voice origin requirements stay in both page specs
- No split of the transaction list requirements (cards, pagination, filters)
- No fix for the differences between specs and code that design.md lists

## Capabilities

### New Capabilities

- `transaction-from-text`: how the system turns a text description into one transaction, which includes field inference, amount breakdowns, recurring transactions, and voice amounts

### Modified Capabilities

- `transactions`: loses 5 requirements about inference; "Transaction Creation from Text Input" and "Voice Input on the Transactions Page" replace 2 requirements that mixed inference with page behavior
- `assistant`: loses 3 requirements about inference; "Transaction Creation from Natural Language" refers to the new spec

## Impact

- **Specs**: `transaction-from-text` (new), `transactions`, `assistant`
- **`telegram-bot-integration` spec**: no change, because the bot gets the rules through the Assistant
- **`mcp-server` spec**: no change, because MCP clients use their own guides and not this agent
- **Backend, frontend, infrastructure**: no change

## Constitution Compliance

- **Backend Hexagonal Architecture**, **Schema-Driven Development**, **Result Pattern**: not applicable, because no code changes
- **Test Strategy**: not applicable, because no behavior changes; the current tests and evals stay valid
- No violations
