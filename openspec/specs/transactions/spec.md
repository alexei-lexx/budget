# Transactions Specification

## Purpose

This domain covers financial transaction management: recording, editing, and deleting income, expense, and refund transactions; browsing the transaction list with pagination, expandable cards, and description previews; filtering by account, category, date range, and type; quick entry via natural language input, transaction duplication, and quick action buttons; description autocomplete; AI-assisted category inference; and visual indicators distinguishing transaction types and deleted references. Transfer operations are covered in the Transfers domain.

## Requirements

### Requirement: Transaction Recording

The system SHALL allow users to create transactions with an account, type, amount, user-provided date, and optional category and description. Transaction amounts MUST be positive.

#### Scenario: User creates an expense transaction

- **GIVEN** a user on the Transactions page
- **WHEN** they open the transaction form, select an account and expense category, choose Expense type, enter a positive amount and date, and submit
- **THEN** the transaction is created and appears at the top of the transaction list

#### Scenario: Zero or negative amounts are rejected

- **GIVEN** the transaction creation form
- **WHEN** the user enters an amount of zero or less
- **THEN** the system prevents creation and shows a validation error

#### Scenario: New transactions appear at the top sorted by creation time

- **GIVEN** the transaction list is visible
- **WHEN** a new transaction is created
- **THEN** it appears at the top of the list regardless of its transaction date

### Requirement: Signed Amount Display

The system SHALL display transaction amounts with a positive sign (+) for INCOME and REFUND transactions and a negative sign (−) for EXPENSE transactions.

#### Scenario: Income transaction shows positive amount

- **GIVEN** an INCOME transaction in the list
- **WHEN** the user views the transaction
- **THEN** the amount is displayed with a + prefix

#### Scenario: Expense transaction shows negative amount

- **GIVEN** an EXPENSE transaction in the list
- **WHEN** the user views the transaction
- **THEN** the amount is displayed with a − prefix

### Requirement: Compound Transaction Amount Display

The system SHALL display, for a transaction that is part of a compound transaction, its own amount together with the compound transaction's shared total (for example, "5 of 15 EUR"), so the user can see it as one fragment of a single purchase. A transaction that is not part of a compound transaction SHALL show only its own amount, unchanged.

#### Scenario: Compound transaction leg shows its amount against the shared total

- **GIVEN** a transaction that is part of a compound transaction with a shared total
- **WHEN** the user views the transaction card
- **THEN** the card shows the transaction's own amount together with the shared total, in the transaction's currency

#### Scenario: Ordinary transaction shows no compound total

- **GIVEN** a transaction that is not part of a compound transaction
- **WHEN** the user views the transaction card
- **THEN** only the transaction's own amount is shown, with no compound total

### Requirement: Transaction Editing

The system SHALL allow users to edit any field of an existing transaction, with account balances recalculating immediately after the edit is saved. The system SHALL reject editing a transaction that belongs to a transfer. Such transactions are edited only through transfer editing.

#### Scenario: User edits a transaction

- **GIVEN** an existing transaction
- **WHEN** the user changes the amount, category, account, or any other field and saves
- **THEN** the updated values are reflected in the transaction list
- AND the affected account balance recalculates

#### Scenario: Editing a transfer leg is rejected

- **GIVEN** a transaction that belongs to a transfer
- **WHEN** a client edits it as a standalone transaction
- **THEN** the request fails
- AND the transfer and account balances are unchanged

### Requirement: Category Type Compatibility

The system SHALL keep the category of a transaction compatible with the transaction type. An income category accepts only income transactions. An expense category accepts only expense and refund transactions. The system SHALL check this rule on each create and each edit, also when the edit keeps the current category or the current category is deleted.

#### Scenario: Income transaction is rejected in an expense category

- **GIVEN** an expense category "Food"
- **WHEN** a client creates an income transaction in "Food"
- **THEN** the request fails with a category type mismatch error
- **AND** no transaction is created

#### Scenario: Type change with a new mismatched category is rejected

- **GIVEN** an expense transaction
- **WHEN** a client changes its type to income and sets the expense category "Food"
- **THEN** the request fails with a category type mismatch error
- **AND** the transaction is unchanged

#### Scenario: Type change that keeps a mismatched category is rejected

- **GIVEN** an expense transaction in the expense category "Food"
- **WHEN** a client changes its type to income and keeps the category
- **THEN** the request fails with a category type mismatch error
- **AND** the transaction keeps its expense type and its category "Food"
- **AND** the account balance is unchanged

#### Scenario: Type change that keeps a compatible category succeeds

- **GIVEN** an expense transaction in the expense category "Food"
- **WHEN** a client changes its type to refund and keeps the category
- **THEN** the transaction is saved as a refund in "Food"

#### Scenario: Type change with a new compatible category succeeds

- **GIVEN** an expense transaction in the expense category "Food"
- **WHEN** a client changes its type to income and sets the income category "Salary"
- **THEN** the transaction is saved as income in "Salary"

#### Scenario: Type change that removes the category succeeds

- **GIVEN** an expense transaction in the expense category "Food"
- **WHEN** a client changes its type to income and removes the category
- **THEN** the transaction is saved as income without a category

#### Scenario: Type change that keeps a deleted mismatched category is rejected

- **GIVEN** an expense transaction in the expense category "Food"
- **AND** the category "Food" is deleted
- **WHEN** a client changes its type to income and keeps the category
- **THEN** the request fails with a category type mismatch error
- **AND** the transaction is unchanged

#### Scenario: Type change that keeps a deleted compatible category succeeds

- **GIVEN** an expense transaction in the expense category "Food"
- **AND** the category "Food" is deleted
- **WHEN** a client changes its type to refund and keeps the category
- **THEN** the transaction is saved as a refund in the deleted category "Food"

### Requirement: Transaction Deletion

The system SHALL allow users to delete transactions with confirmation, updating account balances immediately. The system SHALL reject deleting a transaction that belongs to a transfer. Such transactions are deleted only through transfer deletion.

#### Scenario: User deletes a transaction

- **GIVEN** an existing transaction
- **WHEN** the user initiates deletion and confirms
- **THEN** the transaction is removed from the list
- AND the account balance recalculates without the deleted transaction

#### Scenario: Deleting a transfer leg is rejected

- **GIVEN** a transaction that belongs to a transfer
- **WHEN** a client deletes it as a standalone transaction
- **THEN** the request fails
- AND the transfer and account balances are unchanged

### Requirement: Refund Transactions

The system SHALL support a REFUND transaction type that increases the account balance, accepts expense categories, and is excluded from expense report totals.

#### Scenario: User creates a refund transaction

- **GIVEN** the transaction form is open
- **WHEN** the user selects the REFUND tab, fills in account, amount, and date, and saves
- **THEN** a REFUND transaction is created and the account balance increases by the refund amount

#### Scenario: Refund can be assigned an expense category

- **GIVEN** the REFUND tab is selected in the transaction form
- **WHEN** the user selects an expense category and saves
- **THEN** the category is saved with the refund transaction

#### Scenario: Refund is excluded from expense reports

- **GIVEN** REFUND transactions exist
- **WHEN** the user views the monthly expense report
- **THEN** refund transaction amounts are not included in expense totals

#### Scenario: Refund category is preserved when the edit form is opened

- **GIVEN** a refund transaction with a category assigned
- **WHEN** the user opens the edit form
- **THEN** the category field is pre-populated with the assigned category
- AND saving without changing the category preserves the original assignment

### Requirement: Expandable Transaction Cards

The system SHALL display transaction cards in a collapsed state by default, expanding on click to reveal the description and action buttons, with multiple cards expandable independently.

#### Scenario: Collapsed card shows essential information only

- **GIVEN** a transaction card in its default collapsed state
- **WHEN** the user views the transactions list
- **THEN** only the transaction date, account name, category name, and signed amount are visible

#### Scenario: Clicking a collapsed card expands it

- **GIVEN** a collapsed transaction card
- **WHEN** the user clicks on it
- **THEN** the card expands showing the full description and the duplicate/edit/delete buttons

#### Scenario: Clicking an expanded card collapses it

- **GIVEN** an expanded transaction card
- **WHEN** the user clicks on the card body (not on action buttons)
- **THEN** the card collapses back to showing only the essential information

#### Scenario: Action button clicks do not collapse the card

- **GIVEN** an expanded transaction card
- **WHEN** the user clicks the edit or delete button
- **THEN** the respective action is triggered and the card remains expanded

#### Scenario: Long descriptions wrap without truncation in expanded view

- **GIVEN** an expanded transaction card with a long description
- **WHEN** the description is displayed in the expanded section
- **THEN** the full text wraps to multiple lines without truncation

#### Scenario: Description and buttons stay stacked at any size or length

- **GIVEN** a transaction card with a description, at any screen size
- **WHEN** the user expands it
- **THEN** the description is stacked above the action buttons, which are right-aligned

#### Scenario: Multiple cards can be expanded simultaneously

- **GIVEN** multiple transaction cards on the page
- **WHEN** the user expands several cards
- **THEN** each expanded card maintains its expanded state independently

### Requirement: Description Preview in Collapsed Cards

The system SHALL display a truncated description preview in the collapsed card header line when a description is present, and hide it from the header when the card is expanded.

#### Scenario: Collapsed card shows description in header

- **GIVEN** a transaction with a description
- **WHEN** the card is in collapsed state
- **THEN** the header line shows: account name _ category name _ description (truncated if it exceeds available width)

#### Scenario: No description shown when transaction has none

- **GIVEN** a transaction with no description
- **WHEN** the card is in collapsed state
- **THEN** the header shows only account name \* category name

#### Scenario: Description is hidden from header when card is expanded

- **GIVEN** a transaction with a description that is in expanded state
- **WHEN** viewing the card header
- **THEN** only account name and category name appear in the header
- AND the full description is visible in the expanded section below

#### Scenario: Description reappears in header when card is collapsed again

- **GIVEN** an expanded transaction card with a description
- **WHEN** the user collapses the card
- **THEN** the description preview reappears in the header line

### Requirement: Visual Distinction Between Transaction Types

The system SHALL display distinct visual indicators for income and refund transactions so users can immediately distinguish them without expanding the card.

#### Scenario: Income and refund transactions have different indicators

- **GIVEN** a transaction list containing both income and refund transactions
- **WHEN** the user views the list
- **THEN** income transactions and refund transactions each display a visually distinct indicator

#### Scenario: Indicators are consistent for all transactions of the same type

- **GIVEN** multiple income transactions and multiple refund transactions
- **WHEN** viewing the transaction list
- **THEN** all income transactions display the same indicator style and all refund transactions display the same indicator style

### Requirement: Deleted Reference Indicators

The system SHALL display archived account and category names in transaction cards with strikethrough text styling to indicate the reference is no longer active.

#### Scenario: Archived account name is struck through

- **GIVEN** a transaction referencing an account that has been archived
- **WHEN** the user views the transaction list
- **THEN** the account name appears with strikethrough text styling

#### Scenario: Archived category name is struck through

- **GIVEN** a transaction referencing a category that has been archived
- **WHEN** the user views the transaction list
- **THEN** the category name appears with strikethrough text styling

#### Scenario: Active references are displayed normally

- **GIVEN** a transaction whose account and category are both active
- **WHEN** the user views the transaction list
- **THEN** neither the account name nor the category name has strikethrough styling

#### Scenario: Strikethrough persists in both collapsed and expanded states

- **GIVEN** a transaction with an archived account reference
- **WHEN** the user expands the transaction card
- **THEN** the strikethrough styling on the account name remains visible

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

### Requirement: Transaction Filtering

The system SHALL allow users to filter transactions by account, category (including uncategorized), date range, and transaction type. Multiple filters combine with AND logic. Filters are applied explicitly via an "Apply" button. The filter panel is toggled open and closed via a dedicated Filter button in the page header action bar; the panel is hidden by default.

#### Scenario: Filter by account

- **GIVEN** the user selects one or more accounts from the account filter and clicks "Apply"
- **WHEN** the filter is applied
- **THEN** only transactions from the selected accounts are displayed

#### Scenario: Filter by category including uncategorized

- **GIVEN** the user selects one or more categories (or "Uncategorized") from the category filter and clicks "Apply"
- **WHEN** the filter is applied
- **THEN** only transactions matching the selected categories are displayed

#### Scenario: Filter by date range

- **GIVEN** the user sets a "date after" and/or "date before" value and clicks "Apply"
- **WHEN** the filter is applied
- **THEN** only transactions with a user-provided transaction date within the specified inclusive range are displayed

#### Scenario: Filter by transaction type

- **GIVEN** the user selects one or more types (INCOME, EXPENSE, REFUND, TRANSFER_IN, TRANSFER_OUT) and clicks "Apply"
- **WHEN** the filter is applied
- **THEN** only transactions of the selected types are displayed

#### Scenario: Multiple filter types combine with AND logic

- **GIVEN** the user selects filters on account, category, date range, and type and clicks "Apply"
- **WHEN** the filter is applied
- **THEN** only transactions matching all active filter criteria simultaneously are displayed

#### Scenario: Clearing filters restores all transactions

- **GIVEN** filters are currently applied
- **WHEN** the user clicks "Clear" and then "Apply"
- **THEN** all transactions are displayed

#### Scenario: No matching results shows an empty state

- **GIVEN** filter criteria are active
- **WHEN** no transactions match the criteria
- **THEN** an empty list with a "No transactions found" message is displayed

#### Scenario: Closing the filter panel does not apply filters

- **GIVEN** the filter panel is open and the user has selected but not yet applied filter criteria
- **WHEN** the user closes the panel by clicking the Filter button
- **THEN** the pending selections are preserved but not applied, and the transaction list is unchanged

### Requirement: Filter Panel Access

The system SHALL provide a Filter toggle button in the Transactions page header. The filter panel SHALL be hidden by default and toggled by clicking the Filter button.

#### Scenario: Filter button opens the panel

- **GIVEN** the filter panel is closed
- **WHEN** the user clicks the Filter button
- **THEN** the filter panel expands inline below the page header

#### Scenario: Filter button closes the panel

- **GIVEN** the filter panel is open
- **WHEN** the user clicks the Filter button again
- **THEN** the filter panel collapses

#### Scenario: Filter button shows active-filter indicator when filters are applied

- **GIVEN** one or more filters are currently applied
- **WHEN** the user views the Transactions page header
- **THEN** the Filter button displays a dot badge indicating active filters

#### Scenario: Filter button dot badge is absent when no filters are applied

- **GIVEN** no filters are currently applied
- **WHEN** the user views the Transactions page header
- **THEN** the Filter button displays no badge

### Requirement: Filter Button Labels and Placement

The system SHALL label the transaction filter action buttons "Apply" and "Clear", with "Clear" positioned on the left and "Apply" positioned on the right, consistent with the form button placement used throughout the application.

#### Scenario: Filter buttons use concise labels

- **GIVEN** the transaction filter panel is open
- **WHEN** the user views the action buttons
- **THEN** one button is labeled "Apply" and another is labeled "Clear"

#### Scenario: Button placement follows application-wide form layout

- **GIVEN** the transaction filter panel is open
- **WHEN** the user views the bottom of the filter panel
- **THEN** the "Clear" button is on the left and the "Apply" button is on the right

### Requirement: Description Autocomplete

The system SHALL suggest previously-used transaction descriptions as the user types in the description field, with a single selection completing the entry and enabling the save button immediately.

#### Scenario: Suggestions appear after typing

- **GIVEN** a user with previous transactions
- **WHEN** they type 2 or more characters in the description field
- **THEN** matching suggestions appear below the field

#### Scenario: Selecting a suggestion populates the field and closes the dropdown

- **GIVEN** suggestions are displayed
- **WHEN** the user clicks a suggestion
- **THEN** the description field is populated with the selected text
- AND the dropdown closes immediately without reappearing

#### Scenario: Save button enables immediately after selection

- **GIVEN** a suggestion has been selected and the description field is populated
- **WHEN** the selection completes
- **THEN** the save button becomes enabled without requiring any further action

#### Scenario: Suggestions are filtered by transaction type

- **GIVEN** a transaction type is selected
- **WHEN** the user types in the description field
- **THEN** suggestions are limited to descriptions from transactions of the same type

### Requirement: Quick Action Buttons

The system SHALL display quick action buttons for the top frequent account/category combinations when a user has sufficient transaction history, pre-filling the form on click. The number of buttons shown SHALL be determined by the user's configured shortcuts limit (defaulting to 3 when not set), within a system range of 1–10.

#### Scenario: Quick action buttons appear with sufficient history

- **GIVEN** a user with 25 or more transactions to the same account/category combination
- **WHEN** they open the transaction form
- **THEN** quick action buttons appear showing up to the user's configured shortcuts limit (default 3) most frequent patterns

#### Scenario: Clicking a quick action pre-fills account and category

- **GIVEN** quick action buttons are displayed
- **WHEN** the user clicks a quick action button
- **THEN** the account and category fields are pre-filled with the corresponding values

#### Scenario: No quick actions for new users

- **GIVEN** a user with no transaction history
- **WHEN** they open the transaction form
- **THEN** no quick action buttons are displayed

### Requirement: Transaction Duplication

The system SHALL allow users to copy a transaction from the expanded card, opening the create form pre-filled with the original data and today's date.

#### Scenario: Copy button is visible on expanded cards

- **GIVEN** a transaction card is expanded
- **WHEN** the user views the expanded area
- **THEN** a "Copy" button is visible to the right of the "Edit" button

#### Scenario: Copying a standard transaction opens the pre-filled form

- **GIVEN** an expanded INCOME, EXPENSE, or REFUND transaction card
- **WHEN** the user clicks "Copy"
- **THEN** the transaction create form opens with all fields pre-filled from the original
- AND the date field is set to today's date

#### Scenario: Duplication does not modify the original

- **GIVEN** a duplicate form is open with pre-filled data
- **WHEN** the user saves the new transaction
- **THEN** a new unique transaction is created
- AND the original transaction remains unchanged

### Requirement: Natural Language Transaction Creation

The system SHALL provide a text input field on the Transactions page that accepts free-text descriptions and uses AI inference to create transactions, showing a loading state during inference and displaying errors when required fields cannot be resolved.

#### Scenario: User creates a transaction from natural language

- **GIVEN** the user types "spent 45 euro at rewe yesterday" into the input and submits
- **WHEN** the system processes the input
- **THEN** a transaction is created with type expense, amount 45, description "rewe", and date set to yesterday
- AND the transaction appears at the top of the list and the input field is cleared

#### Scenario: Transaction type defaults to expense when no indicator is present

- **GIVEN** the user types "20" and submits
- **WHEN** the system infers the transaction type
- **THEN** the transaction type defaults to expense

#### Scenario: Income keywords set the type to income

- **GIVEN** the user types "received salary 4500 PLN" and submits
- **WHEN** the system infers the transaction type
- **THEN** the transaction type is set to income

#### Scenario: Refund keyword sets the type to refund

- **GIVEN** the user types "got a refund from zalando 29.99" and submits
- **WHEN** the system infers the transaction type
- **THEN** the transaction type is set to refund

#### Scenario: Account is inferred by currency when input mentions a currency

- **GIVEN** the user has one account in EUR
- **WHEN** they type "spent 45 euro at rewe" and submit
- **THEN** the EUR account is automatically selected without the user specifying it

#### Scenario: AI declines when no accounts exist

- **GIVEN** the user has no accounts
- **WHEN** they submit any text
- **THEN** an error is shown indicating the transaction could not be created

#### Scenario: Missing amount results in an error with preserved input

- **GIVEN** the user submits text with no numeric or written amount value
- **WHEN** the system cannot resolve the required amount
- **THEN** an error message is displayed and the input text is preserved unchanged

#### Scenario: Alternative amounts result in an error

- **GIVEN** the user submits text containing two or more alternative amount values (e.g. "paid 10 or 20 euros")
- **WHEN** the system cannot determine which amount to use
- **THEN** an error message is displayed and the input text is preserved unchanged

#### Scenario: Loading state is shown during inference

- **GIVEN** the user submits valid input
- **WHEN** the AI inference is in progress
- **THEN** the input field and submit button are disabled and a loading indicator is shown

#### Scenario: Empty input is blocked before reaching the AI service

- **GIVEN** the input field is empty or contains only whitespace
- **WHEN** the user attempts to submit
- **THEN** submission is prevented client-side without invoking the AI service

#### Scenario: Only one transaction is persisted per submission

- **GIVEN** the user submits a natural language description
- **WHEN** the AI processes the request
- **THEN** exactly one transaction is persisted regardless of how many creation attempts the agent makes

#### Scenario: Agent retry after failure still creates the transaction

- **GIVEN** the agent's first creation attempt fails
- AND the agent retries
- **THEN** the retry succeeds and exactly one transaction is persisted

### Requirement: Amount Breakdown in Natural Language Input

When the natural language text gives an amount breakdown and no total, the system SHALL create one transaction with the sum of the breakdown as its amount. The system SHALL infer the other fields with the same rules as for text with one amount. Multiple amounts that are not an amount breakdown (for example, "paid 10 or 20 euros") SHALL continue to result in an error.

#### Scenario: Amount breakdown is summed into one transaction

- **GIVEN** the user submits "meat 2 and milk 3 euro"
- **WHEN** the system processes the input
- **THEN** one transaction is created with amount 5
- AND the description lists the purchased items

#### Scenario: Amount breakdown across categories gives one transaction

- **GIVEN** the user submits "meat 2 and shampoo 3 euro"
- **WHEN** the system processes the input
- **THEN** one transaction is created with amount 5
- AND the category is inferred with the same rules as for text with one amount

#### Scenario: Alternative amounts still result in an error

- **GIVEN** the user submits "paid 10 or 20 euros"
- **WHEN** the system processes the input
- **THEN** no transaction is created
- AND an error message is displayed and the input text is preserved unchanged

### Requirement: Category Inference from Transaction History

The system SHALL use the user's recent transaction history to improve category assignment for ambiguous inputs, while preserving semantic inference for clear matches and gracefully handling absent history.

#### Scenario: Repeated correction pattern is applied to ambiguous input

- **GIVEN** the user has 3 or more transactions with similar descriptions all assigned to the same category
- **WHEN** the user enters a new ambiguous description closely matching that pattern
- **THEN** the system assigns the historically-preferred category

#### Scenario: Strong semantic match takes precedence over history

- **GIVEN** historical transactions point toward one category
- **WHEN** the user enters a description with a clear semantic match to a different category
- **THEN** the semantically correct category is assigned

#### Scenario: New users receive category inference without transaction history

- **GIVEN** a user with no prior transactions
- **WHEN** they enter a transaction description
- **THEN** the system infers a category using semantic understanding without errors

#### Scenario: Conflicting history falls back to semantic inference

- **GIVEN** historical transactions for similar descriptions are split across multiple categories
- **WHEN** the user enters a new similar description
- **THEN** the system treats the conflict as ambiguous and falls back to semantic-only inference

### Requirement: Recurring Transaction Inference from History

The system SHALL resolve a missing amount by searching the user's transaction history, up to the last twelve months, for transactions matching the description, before treating the amount as unresolved. When at least two matching transactions agree on the exact same amount, the system SHALL treat it as a recurring transaction and create the new transaction, dated today, using the type, account, category, amount, and description of the most recent match, with any detail stated explicitly in the new submission overriding the matched value. When fewer than two transactions match, the matches disagree on the amount, or no transaction matches within the last twelve months, the system SHALL treat the amount as unresolved.

#### Scenario: Recurring transaction match is used when history agrees on amount

- **GIVEN** the user has a monthly transaction described "gym abo" for 50 EUR, recorded consistently over recent months
- **WHEN** the user types "gym" with no amount and submits
- **THEN** a transaction is created today for 50 EUR, with the same account, category, and description as the matched transactions

#### Scenario: A single matching transaction is not treated as a recurring pattern

- **GIVEN** the user has exactly one transaction matching the described subject
- **WHEN** the user types the same subject with no amount and submits
- **THEN** no transaction is created and an error message is displayed

#### Scenario: Varying history is not treated as a recurring pattern

- **GIVEN** the user has several transactions described "groceries", each for a different amount
- **WHEN** the user types "groceries" with no amount and submits
- **THEN** no transaction is created and an error message is displayed, the same as when no amount can be resolved

#### Scenario: No match within the last twelve months leaves the amount unresolved

- **GIVEN** the user has no transaction matching the described subject within the last twelve months
- **WHEN** the user types text with no amount and submits
- **THEN** no transaction is created and an error message is displayed

### Requirement: Dialog Escape Key Dismissal

The system SHALL close any open transaction or transfer form dialog when the user
presses Escape, regardless of which element inside or around the dialog currently
holds focus.

#### Scenario: Escape closes the dialog when a form field has focus

- **GIVEN** a transaction or transfer form dialog is open and an input field has focus
- **WHEN** the user presses Escape
- **THEN** the dialog closes and the transactions page is shown

#### Scenario: Escape closes the dialog after an outside-click attempt

- **GIVEN** a transaction or transfer form dialog is open
- AND the user has previously clicked outside the dialog (triggering the wobble animation)
- **WHEN** the user presses Escape
- **THEN** the dialog closes and the transactions page is shown

#### Scenario: Clicking outside the dialog does not close it

- **GIVEN** a transaction or transfer form dialog is open
- **WHEN** the user clicks on the page backdrop outside the dialog
- **THEN** the dialog remains open
- AND a wobble animation plays to indicate the dialog is persistent

### Requirement: Text Input for Transaction Submission

The system SHALL provide a text input area on the Transactions page that auto-grows with content, supports keyboard submission via Enter, and includes a clear button when content is present.

#### Scenario: Pressing Enter submits the form

- **GIVEN** the user has typed text into the input field
- **WHEN** they press Enter
- **THEN** the form is submitted identically to clicking the submit button

#### Scenario: Clear button removes content

- **GIVEN** the user has typed text into the input field
- **WHEN** a clear icon is visible and they click it
- **THEN** the input content is cleared and the clear icon disappears

#### Scenario: Input area grows with multi-line content

- **GIVEN** the user types enough text to span multiple lines
- **WHEN** viewing the input area
- **THEN** the area grows vertically to show all content, up to a maximum of 4 rows

#### Scenario: Clear icon is not shown when input is empty

- **GIVEN** the input field is empty
- **WHEN** viewing the component
- **THEN** no clear icon is displayed

### Requirement: Agent Trace Access on Transactions Page

The system SHALL expose the agent trace for each natural language transaction creation via the createTransactionFromText GraphQL mutation. A trigger button SHALL always be visible near the natural language input submit button, starting disabled, and becoming enabled after each completed AI response — success or failure — to give the user access to the agent trace panel for that response.

#### Scenario: Trace is available after creating a transaction from text

- **WHEN** the user submits natural language input and the AI successfully creates a transaction
- **THEN** the agent trace for that response is available and the trigger button becomes enabled

#### Scenario: Trace is available after a failed natural language transaction creation

- **WHEN** the user submits natural language input and the AI fails to create a transaction
- **THEN** the agent trace for that response is available and the trigger button becomes enabled

#### Scenario: Trigger button is positioned near the natural language submit button

- **WHEN** the transactions page is viewed after a natural language transaction has been created
- **THEN** the trigger button is displayed in the same area as the natural language input submit button

### Requirement: Focus Restored After Natural Language Transaction Creation

The system SHALL return focus to the natural language text input field immediately after a transaction is successfully created on **desktop (non-mobile) devices only**, so the user can enter the next transaction without a manual click. On mobile/touch devices, focus SHALL NOT be restored automatically, to prevent the virtual keyboard from opening unexpectedly.

#### Scenario: Input receives focus after successful creation on desktop

- **GIVEN** the user submitted natural language text and a transaction was created
- AND the user is on a desktop (non-mobile) device
- **WHEN** the input field is cleared
- **THEN** the text input field automatically receives focus

#### Scenario: Input does not receive focus after successful creation on mobile

- **GIVEN** the user submitted natural language text and a transaction was created
- AND the user is on a mobile device
- **WHEN** the input field is cleared
- **THEN** the text input field does NOT automatically receive focus
- AND the virtual keyboard remains closed

### Requirement: Account Balance Refresh After Natural Language Transaction Creation

The system SHALL refresh account balances immediately after a transaction is successfully created via the natural language text input, so that the Accounts page reflects the new transaction without a manual page refresh.

#### Scenario: Account balance updates immediately after text-input transaction creation

- **GIVEN** the user is on the Transactions page and has an account with a known balance
- **WHEN** they create a transaction via the natural language text input and navigate to the Accounts page
- **THEN** the account balance reflects the newly created transaction without requiring a manual page refresh

### Requirement: Voice Input for Natural Language Transaction Creation

The system SHALL provide a mic button inside the natural language text input area that captures speech via the browser's Web Speech API and auto-submits the transcript to the transaction creation pipeline, passing a voice origin flag so the AI agent can validate the inferred amount. The mic button SHALL only appear on devices where the Web Speech API is supported. Speech recognition SHALL use the user's saved voice input language when set, falling back to the browser's default language when not set.

#### Scenario: Mic button is visible when Web Speech API is supported

- **GIVEN** the user is on the Transactions page
- **WHEN** the browser supports the Web Speech API
- **THEN** a mic button is displayed inside the natural language text input area

#### Scenario: Mic button is hidden when Web Speech API is not supported

- **GIVEN** the user is on the Transactions page
- **WHEN** the browser does not support the Web Speech API
- **THEN** no mic button is displayed and the input area remains fully functional for keyboard input

#### Scenario: Tapping the mic starts recording

- **GIVEN** the mic button is visible and idle
- **WHEN** the user taps the mic button
- **THEN** the browser requests microphone permission if not already granted and speech recognition begins

#### Scenario: Mic icon pulses red while recording

- **GIVEN** speech recognition is active
- **WHEN** the user views the mic button
- **THEN** the mic icon is displayed in red with a pulsing animation to indicate active listening

#### Scenario: Recording auto-stops after silence

- **GIVEN** speech recognition is active
- **WHEN** the user stops speaking and a pause is detected
- **THEN** speech recognition stops automatically without requiring a manual tap to stop

#### Scenario: Transcript is auto-submitted with voice origin signal

- **GIVEN** speech recognition has produced a non-empty transcript
- **WHEN** recognition ends
- **THEN** the transcript is submitted to the transaction creation pipeline with a signal indicating the input came from voice

#### Scenario: Empty transcript returns to idle silently

- **GIVEN** speech recognition ends with no detected speech
- **WHEN** the transcript is empty
- **THEN** the mic button returns to its idle state and no error or notification is shown to the user

#### Scenario: Tapping the mic does not open the virtual keyboard

- **GIVEN** the user is on a mobile device
- **WHEN** the user taps the mic button (regardless of whether the textarea has focus)
- **THEN** the virtual keyboard does not open

#### Scenario: Mic button and text input are disabled during AI inference

- **GIVEN** a voice transcript has been submitted and AI inference is in progress
- **WHEN** the user views the input area
- **THEN** the mic button and text input are disabled until inference completes

#### Scenario: Voice input uses the user's saved language

- **GIVEN** the user has saved a voice input language in Settings
- **WHEN** they tap the mic button on the Transactions page
- **THEN** speech recognition uses the saved language

#### Scenario: Voice input falls back to browser language when none is saved

- **GIVEN** the user has not saved a voice input language
- **WHEN** they tap the mic button on the Transactions page
- **THEN** speech recognition uses the browser's default language

#### Scenario: Agent uses history to pick the most realistic amount interpretation

- **GIVEN** the user says "two thirty four bananas" and speech-to-text transcribes it as "234 bananas"
- **WHEN** the agent processes the input knowing it came from voice and finds similar past transactions around 2–3 EUR
- **THEN** the agent creates the transaction with amount 2.34

#### Scenario: Agent saves the amount as-is when no history is available

- **GIVEN** the user says something that produces an integer amount and there are no similar past transactions to validate against
- **WHEN** the agent processes the input knowing it came from voice
- **THEN** the transaction is created with the amount as transcribed

#### Scenario: Keyboard submission does not trigger voice amount validation

- **GIVEN** the user types "234 bananas" directly via keyboard and submits
- **WHEN** the system processes the input
- **THEN** the agent creates the transaction with amount 234 without applying voice amount validation

### Requirement: Voice Space-Separated Amount Recognition

The system SHALL interpret two adjacent integers separated by a space in voice-originated input as a single decimal amount, where the second integer is the fractional part, padded with a leading zero only when it is a single digit (e.g. "12 54" → 12.54, "12 5" → 12.05). This handles speech-to-text outputs where a spoken price like "twelve fifty-four" becomes "12 54". When the two integers are the only numbers in the input, the system SHALL treat them as a decimal price and look up similar past transactions to confirm the amount is realistic before creating the transaction. This rule applies only to voice-originated input; keyboard-typed input is unaffected.

#### Scenario: Two-digit fractional part in voice input is treated as decimal amount

- **GIVEN** the user says "apples, bananas twelve fifty-four" and speech-to-text transcribes it as "apples, bananas 12 54"
- **WHEN** the agent processes the input knowing it came from voice
- **THEN** the transaction is created with amount 12.54

#### Scenario: Single-digit fractional part in voice input is padded and treated as decimal amount

- **GIVEN** the user says "coffee twelve five" and speech-to-text transcribes it as "coffee 12 5"
- **WHEN** the agent processes the input knowing it came from voice
- **THEN** the transaction is created with amount 12.05

#### Scenario: Keyboard input with two adjacent integers is rejected as multiple amounts

- **GIVEN** the user types "apples, bananas 12 54" using the keyboard
- **WHEN** the agent processes the input knowing it came from keyboard
- **THEN** the transaction is NOT created and an error is returned indicating multiple amounts were found

### Requirement: Voice Colon-Amount Recognition

The system SHALL interpret colon-separated digit strings (one or two digits, a colon, one or two digits) in voice-originated input as decimal amounts, where the digits before the colon are the whole part and the digits after are the fractional part. This handles speech-to-text outputs such as "11:23" produced when the user dictates a decimal amount like "eleven twenty three". When the surrounding wording explicitly frames the colon string as a clock time (e.g., "at 12:34", "around 7:30", "by 18:00"), the system SHALL treat it as a time and not as an amount. This rule applies only to voice-originated input; keyboard-typed input is unaffected.

#### Scenario: Bare colon string is recorded as a decimal amount

- **GIVEN** the user says "eleven twenty three" and speech-to-text transcribes it as "11:23"
- **WHEN** the agent processes the input knowing it came from voice
- **THEN** the transaction is created with amount 11.23

#### Scenario: Colon amount in mixed text is recorded as a decimal

- **GIVEN** the user says something that speech-to-text transcribes as "groceries 7:50"
- **WHEN** the agent processes the input knowing it came from voice
- **THEN** the transaction is created with amount 7.50 and a description derived from the remaining wording

#### Scenario: Locative "at" near a colon string is recognised as a place reference

- **GIVEN** the user says something that speech-to-text transcribes as "lunch 11:23 at cafe"
- **WHEN** the agent processes the input knowing it came from voice
- **THEN** the transaction is created with amount 11.23 because "at cafe" identifies a place, not a time

#### Scenario: Time-context wording prevents amount inference from a colon string

- **GIVEN** the user says something that speech-to-text transcribes as "I brought coffee at 12:34"
- **WHEN** the agent processes the input knowing it came from voice
- **THEN** the colon string is treated as a time, no amount can be inferred, and no transaction is created

#### Scenario: Amount alongside an explicit time reference

- **GIVEN** the user says something that speech-to-text transcribes as "transferred 100 at 15:30"
- **WHEN** the agent processes the input knowing it came from voice
- **THEN** the transaction is created with amount 100 and the colon string is ignored as a time reference

#### Scenario: Keyboard submission does not trigger colon-amount disambiguation

- **GIVEN** the user types "11:23" directly via keyboard and submits
- **WHEN** the system processes the input
- **THEN** the colon-amount rule is not applied and the agent does not coerce the colon string into 11.23

### Requirement: Voice Origin Preserved on Re-submission

The system SHALL retain the voice origin flag for a submission when the text was populated by voice and has not been subsequently modified by the user. When the initial voice-originated submission fails (e.g. due to a network error) and the user presses the submit button again without editing the text, the re-submission SHALL be treated as voice input and the AI agent SHALL apply the same voice amount-inference rules as for the original submission. If the user edits the text after the voice transcript was inserted — including correcting a single character — the voice origin flag SHALL be cleared and the re-submission SHALL be treated as keyboard input.

#### Scenario: Unedited voice input re-submitted with voice origin flag

- **GIVEN** the user submitted a voice transcript on the Transactions page and the submission failed
- **AND** the user has not edited the text since the transcript was inserted
- **WHEN** the user presses the submit button again
- **THEN** the submission is sent with the voice origin flag set
- **AND** the AI agent applies voice amount-inference rules

#### Scenario: Editing after voice input clears voice origin flag

- **GIVEN** the user submitted a voice transcript on the Transactions page and the submission failed
- **AND** the user has edited the text after the transcript was inserted
- **WHEN** the user presses the submit button again
- **THEN** the submission is sent without the voice origin flag
- **AND** the AI agent treats the amount as literal keyboard input

#### Scenario: Voice origin flag is cleared after a successful submission

- **GIVEN** the user submitted a voice transcript and the submission succeeded
- **WHEN** the user types new text and submits again
- **THEN** the new submission is treated as keyboard input, not voice input

### Requirement: Abort Natural Language Transaction Creation

The system SHALL allow the user to cancel an in-flight natural language transaction creation request at any time while the AI is processing.
When aborted, the system SHALL immediately return to idle state and no transaction SHALL be created.
The input text SHALL be preserved after abort so the user can edit and resubmit without retyping.

#### Scenario: Stop button appears while request is in progress

- **WHEN** a natural language transaction creation request is in flight
- **THEN** a stop button is displayed in place of the send button

#### Scenario: Clicking stop cancels the request and restores idle state

- **GIVEN** a natural language transaction creation request is in flight
- **WHEN** the user clicks the stop button
- **THEN** the request is cancelled, the loading indicator disappears, and the input is re-enabled

#### Scenario: Input text is preserved after abort

- **GIVEN** the user submitted natural language text and then aborted the request
- **WHEN** the abort completes
- **THEN** the input field still contains the text the user submitted

#### Scenario: No transaction is created when request is aborted

- **GIVEN** a natural language transaction creation request is in flight
- **WHEN** the user aborts the request
- **THEN** no transaction is added to the list

#### Scenario: Send button returns after abort

- **GIVEN** the user aborted a request
- **WHEN** the abort completes
- **THEN** the stop button is replaced by the send button, and the user can submit a new request

### Requirement: Transactions Page Header Buttons

The system SHALL show the Filter, Add Transaction, and Add Transfer buttons in the Transactions page header, in this order. On a screen 600 pixels wide or wider, each button SHALL show a label and an icon, the Filter button SHALL be at the left edge of the header, and the other buttons SHALL be at the right edge. On a narrower screen, each button SHALL show only an icon with an accessible aria-label, and the buttons SHALL be centered in the header. When the buttons do not fit on one line, the row SHALL wrap onto additional lines instead of overflowing or hiding a button.

#### Scenario: Header buttons show labels on wider screens

- **GIVEN** the user is on a screen 600 pixels wide or wider
- **WHEN** the user views the Transactions page header
- **THEN** the Filter, Add Transaction, and Add Transfer buttons each show a label and an icon

#### Scenario: Header buttons are icon-only on mobile

- **GIVEN** the user is on a screen narrower than 600 pixels
- **WHEN** the user views the Transactions page header
- **THEN** the Filter, Add Transaction, and Add Transfer buttons each show only an icon with an accessible aria-label

#### Scenario: Header buttons appear in a fixed order

- **GIVEN** the user is on the Transactions page
- **WHEN** the user views the page header
- **THEN** the buttons appear in this order: Filter, Add Transaction, Add Transfer

#### Scenario: Filter button is left-aligned and add buttons are right-aligned on wider screens

- **GIVEN** the user is on a screen 600 pixels wide or wider
- **WHEN** the user views the Transactions page header
- **THEN** the Filter button is at the left edge of the header
- **AND** the Add Transaction and Add Transfer buttons are at the right edge of the header

#### Scenario: Header buttons are centered on mobile

- **GIVEN** the user is on a screen narrower than 600 pixels
- **WHEN** the user views the Transactions page header
- **THEN** the buttons are centered in the header

#### Scenario: Header row wraps when buttons do not fit on one line

- **GIVEN** the Filter, Add Transaction, and Add Transfer buttons together are wider than the header
- **WHEN** the user views the Transactions page header
- **THEN** the buttons wrap onto a second line and every button remains visible
