# Spec Delta

## MODIFIED Requirements

### Requirement: Transaction Pagination

The system SHALL load transactions in batches using a "Load More" button, supporting large transaction histories without degrading performance.

#### Scenario: Initial page load shows first batch

- **GIVEN** a user with more than 20 transactions
- **WHEN** they view the Transactions page
- **THEN** the first batch of transactions loads and a "Load More" button appears

#### Scenario: Load More loads the next batch

- **GIVEN** the "Load More" button is visible
- **WHEN** the user clicks it
- **THEN** the next batch of transactions loads and appears below the existing list

#### Scenario: Load More disappears when all transactions are shown

- **GIVEN** all transactions have been loaded
- **WHEN** viewing the page
- **THEN** the "Load More" button is no longer shown

#### Scenario: Pagination works with active filters

- **GIVEN** filters are applied to the transaction list
- **WHEN** the user clicks "Load More"
- **THEN** the next batch of transactions matching the active filters is loaded

#### Scenario: Pagination works with date filters applied

- **GIVEN** date range filters are applied
- **WHEN** the user clicks "Load More"
- **THEN** the next page of date-filtered transactions loads without errors or duplicates

#### Scenario: Page shows how many of the matching transactions are loaded

- **GIVEN** a user with more matching transactions than one batch shows, with or without active filters
- **WHEN** they view the Transactions page
- **THEN** the page shows the number of loaded transactions and the number of all transactions that match the active filters
