# Spec Delta

## MODIFIED Requirements

### Requirement: List Transactions via MCP

The system SHALL provide an MCP tool named `get_transactions` that lists the authenticated user's transactions filtered by date range and, optionally, by account, category, and type. The tool SHALL return the transactions in pages of at most 100, newest date first.

**Requires guides:** `basics`

**Input:**

- `startDate` (required, string, format `YYYY-MM-DD`) — inclusive start of the date range
- `endDate` (required, string, format `YYYY-MM-DD`) — inclusive end of the date range
- `accountIds` (optional, array of strings) — restrict results to these account IDs
- `categoryIds` (optional, array of strings) — restrict results to these category IDs
- `types` (optional, array of enum: `INCOME`, `EXPENSE`, `TRANSFER_IN`, `TRANSFER_OUT`, `REFUND`) — restrict results to these transaction types
- `after` (optional, non-empty string) — the `endCursor` of the previous page; absent for the first page
- `guideTokens` (required, array of strings) — a valid, current token for each guide this tool requires: `basics`

**Returns:** an object with:

- `transactions` (array) — the transactions of the page, each with:
  - `id` (string) — transaction identifier
  - `accountId` (string) — associated account ID
  - `categoryId` (string, absent when uncategorised) — associated category ID
  - `type` (enum: `INCOME`, `EXPENSE`, `TRANSFER_IN`, `TRANSFER_OUT`, `REFUND`)
  - `amount` (number) — transaction amount
  - `currency` (string) — currency code
  - `date` (string, format `YYYY-MM-DD`)
  - `description` (string, absent when not set)
  - `transferId` (string, absent unless the transaction is part of a transfer)
- `pageInfo` (object) — with:
  - `hasNextPage` (boolean) — true when more transactions can follow; the next page can be empty
  - `endCursor` (string, absent when the page has no transactions) — the value to pass as `after` for the next page

**Validation:**

- `startDate` MUST NOT be after `endDate`
- `after`, when given, MUST NOT be empty

**Tool description:** the description SHALL tell the agent to call the tool again with the same filters and `after` set to `pageInfo.endCursor`, exactly as given, while `pageInfo.hasNextPage` is true.

#### Scenario: Agent lists transactions in a date range

- **GIVEN** an authenticated MCP connection
- **WHEN** the agent invokes `get_transactions` with a valid `startDate` and `endDate` and a valid `basics` guide token
- **THEN** the user's own transactions within that range are returned in `transactions`, each with `id`, `accountId`, `categoryId`, `type`, `amount`, `currency`, `date`, `description`, and `transferId`, and no other user's transactions are included

#### Scenario: Agent filters transactions by account, category, and type

- **GIVEN** an authenticated MCP connection
- **WHEN** the agent invokes `get_transactions` with `accountIds`, `categoryIds`, and/or `types` in addition to a date range and a valid `basics` guide token
- **THEN** only transactions matching all supplied filters are returned

#### Scenario: Inverted date range is rejected

- **GIVEN** an authenticated MCP connection
- **WHEN** the agent invokes `get_transactions` with a `startDate` after `endDate` and a valid `basics` guide token
- **THEN** the tool reports a validation failure and returns no transactions

#### Scenario: Date range longer than 365 days is accepted

- **GIVEN** an authenticated MCP connection and transactions that span more than 365 days
- **WHEN** the agent invokes `get_transactions` with a date range spanning more than 365 days and a valid `basics` guide token
- **THEN** the transactions within that range are returned

#### Scenario: First page when more transactions match

- **GIVEN** an authenticated MCP connection and more than 100 transactions that match the filters
- **WHEN** the agent invokes `get_transactions` without `after`
- **THEN** the 100 newest matching transactions are returned
- **AND** `pageInfo.hasNextPage` is true and `pageInfo.endCursor` is present

#### Scenario: Agent requests the next page

- **GIVEN** a previous page of `get_transactions` with `pageInfo.hasNextPage` true
- **WHEN** the agent invokes `get_transactions` with the same filters and `after` set to the `pageInfo.endCursor` of that page
- **THEN** the next matching transactions are returned, older than or as old as the last transaction of the previous page
- **AND** no transaction of the previous page is returned again

#### Scenario: Last page

- **GIVEN** an authenticated MCP connection
- **WHEN** the agent invokes `get_transactions` for a page that holds the last matching transaction
- **THEN** `pageInfo.hasNextPage` is false

#### Scenario: Next page is empty

- **GIVEN** a previous page of `get_transactions` with `pageInfo.hasNextPage` true and no more matching transactions after it
- **WHEN** the agent invokes `get_transactions` with the same filters and `after` set to the `pageInfo.endCursor` of that page
- **THEN** `transactions` is empty, `pageInfo.hasNextPage` is false, and `pageInfo.endCursor` is absent

#### Scenario: No transactions match

- **GIVEN** an authenticated MCP connection and no transactions that match the filters
- **WHEN** the agent invokes `get_transactions`
- **THEN** `transactions` is empty, `pageInfo.hasNextPage` is false, and `pageInfo.endCursor` is absent

#### Scenario: Empty `after` is rejected

- **GIVEN** an authenticated MCP connection
- **WHEN** the agent invokes `get_transactions` with `after` set to an empty string
- **THEN** the tool reports a validation failure and returns no transactions

#### Scenario: Invalid `after` fails

- **GIVEN** an authenticated MCP connection
- **WHEN** the agent invokes `get_transactions` with an `after` value that is not a cursor from this tool
- **THEN** the tool reports a general failure without internal details and returns no transactions

#### Scenario: Agent invokes `get_transactions` without a valid guide token

- **GIVEN** an authenticated MCP connection
- **WHEN** the agent invokes `get_transactions` without a valid `basics` guide token
- **THEN** the tool returns a failure naming the required guide and no transactions are returned
