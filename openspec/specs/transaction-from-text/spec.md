# Transaction from Text Specification

## Purpose

This domain covers how the system turns a text description of a money movement into one transaction: inference of each field, amount breakdowns, recurring transactions, and amounts from voice input. The page or chat that accepts the text defines how the user enters it and sees the result.

## Requirements

### Requirement: Transaction Inference from Text

The system SHALL infer the type, amount, account, category, date, and description of a transaction from free text, and create the transaction. The type SHALL default to expense and the date SHALL default to today. When a required field cannot be resolved, the system SHALL NOT create a transaction.

#### Scenario: Transaction is created from text

- **GIVEN** the text is "spent 45 euro at rewe yesterday"
- **WHEN** the system processes the text
- **THEN** a transaction is created with type expense, amount 45, description "rewe", and date set to yesterday

#### Scenario: Transaction type defaults to expense when no indicator is present

- **GIVEN** the text is "20"
- **WHEN** the system infers the transaction type
- **THEN** the transaction type defaults to expense

#### Scenario: Income keywords set the type to income

- **GIVEN** the text is "received salary 4500 PLN"
- **WHEN** the system infers the transaction type
- **THEN** the transaction type is set to income

#### Scenario: Refund keyword sets the type to refund

- **GIVEN** the text is "got a refund from zalando 29.99"
- **WHEN** the system infers the transaction type
- **THEN** the transaction type is set to refund

#### Scenario: Account is inferred by currency when the text mentions a currency

- **GIVEN** the user has one account in EUR
- **WHEN** the system processes the text "spent 45 euro at rewe"
- **THEN** the EUR account is selected

#### Scenario: No transaction is created when no accounts exist

- **GIVEN** the user has no accounts
- **WHEN** the system processes any text
- **THEN** no transaction is created

#### Scenario: No transaction is created when the amount is missing

- **GIVEN** the text has no numeric or written amount
- **AND** the amount cannot be resolved from the transaction history
- **WHEN** the system processes the text
- **THEN** no transaction is created

### Requirement: One Transaction per Description

The system SHALL create at most one transaction for each description that it processes, regardless of how many creation attempts the agent makes.

#### Scenario: Only one transaction is persisted per description

- **GIVEN** the system processes one description
- **WHEN** the agent makes one or more creation attempts
- **THEN** no more than one transaction is persisted

#### Scenario: Agent retry after failure still creates the transaction

- **GIVEN** the first creation attempt of the agent fails
- **WHEN** the agent retries
- **THEN** the retry succeeds and exactly one transaction is persisted

### Requirement: Amount Breakdown in Text

When the text gives an amount breakdown and no total, the system SHALL create one transaction with the sum of the breakdown as its amount. The system SHALL infer the other fields with the same rules as for text with one amount. When the text gives multiple amounts that are not an amount breakdown, the system SHALL NOT create a transaction.

#### Scenario: Amount breakdown is summed into one transaction

- **GIVEN** the text is "meat 2 and milk 3 euro"
- **WHEN** the system processes the text
- **THEN** one transaction is created with amount 5
- **AND** the description lists the purchased items

#### Scenario: Amount breakdown across categories gives one transaction

- **GIVEN** the text is "meat 2 and shampoo 3 euro"
- **WHEN** the system processes the text
- **THEN** one transaction is created with amount 5
- **AND** the category is inferred with the same rules as for text with one amount

#### Scenario: Alternative amounts do not create a transaction

- **GIVEN** the text is "paid 10 or 20 euros"
- **WHEN** the system processes the text
- **THEN** no transaction is created

### Requirement: Category Inference from Transaction History

The system SHALL use the user's recent transaction history to improve category assignment for ambiguous text, while preserving semantic inference for clear matches and gracefully handling absent history.

#### Scenario: Repeated correction pattern is applied to ambiguous text

- **GIVEN** the user has 3 or more transactions with similar descriptions all assigned to the same category
- **WHEN** the system processes a new ambiguous description that closely matches that pattern
- **THEN** the system assigns the historically-preferred category

#### Scenario: Strong semantic match takes precedence over history

- **GIVEN** historical transactions point toward one category
- **WHEN** the system processes a description with a clear semantic match to a different category
- **THEN** the semantically correct category is assigned

#### Scenario: New users receive category inference without transaction history

- **GIVEN** a user with no prior transactions
- **WHEN** the system processes a transaction description
- **THEN** the system infers a category using semantic understanding without errors

#### Scenario: Conflicting history falls back to semantic inference

- **GIVEN** historical transactions for similar descriptions are split across multiple categories
- **WHEN** the system processes a new similar description
- **THEN** the system treats the conflict as ambiguous and falls back to semantic-only inference

### Requirement: Recurring Transaction Inference from History

When the text has no amount, the system SHALL search the user's transactions of up to the last twelve months for matches with the description. When at least two matches have the exact same amount, the system SHALL create the transaction, dated today, with the type, account, category, amount, and description of the most recent match. Details stated in the text SHALL override the matched values. Otherwise, the amount SHALL stay unresolved.

#### Scenario: Recurring transaction match is used when history agrees on amount

- **GIVEN** the user has a monthly transaction described "gym abo" for 50 EUR, recorded consistently over recent months
- **WHEN** the system processes the text "gym"
- **THEN** a transaction is created today for 50 EUR, with the same account, category, and description as the matched transactions

#### Scenario: Stated details override the matched values

- **GIVEN** the user has a monthly transaction described "gym abo" for 50 EUR, recorded consistently over recent months
- **WHEN** the system processes the text "gym yesterday"
- **THEN** a transaction is created for 50 EUR with the date set to yesterday

#### Scenario: A single matching transaction is not treated as a recurring pattern

- **GIVEN** the user has exactly one transaction that matches the described subject
- **WHEN** the system processes text with the same subject and no amount
- **THEN** no transaction is created

#### Scenario: Varying history is not treated as a recurring pattern

- **GIVEN** the user has several transactions described "groceries", each for a different amount
- **WHEN** the system processes the text "groceries"
- **THEN** no transaction is created

#### Scenario: No match within the last twelve months leaves the amount unresolved

- **GIVEN** the user has no transaction that matches the described subject within the last twelve months
- **WHEN** the system processes text with no amount
- **THEN** no transaction is created

### Requirement: Voice Amount Validation

When the text comes from voice input, the system SHALL consider that speech recognition can lose the decimal separator of an amount, and SHALL use similar past transactions to select the most realistic amount. When the text comes from the keyboard, the system SHALL use the amount literally.

#### Scenario: History selects the most realistic amount interpretation

- **GIVEN** the user says "two thirty four bananas" and speech-to-text transcribes it as "234 bananas"
- **AND** similar past transactions are around 2–3 EUR
- **WHEN** the system processes the text as voice input
- **THEN** the transaction is created with amount 2.34

#### Scenario: Amount is used as transcribed when no history is available

- **GIVEN** the transcript contains an integer amount
- **AND** the user has no similar past transactions
- **WHEN** the system processes the text as voice input
- **THEN** the transaction is created with the amount as transcribed

#### Scenario: Keyboard input does not trigger voice amount validation

- **GIVEN** the user types "234 bananas"
- **WHEN** the system processes the text as keyboard input
- **THEN** the transaction is created with amount 234

### Requirement: Voice Space-Separated Amount Recognition

When two adjacent integers separated by a space are the only numbers in voice input, the system SHALL interpret them as one decimal amount. The second integer is the fractional part, padded with a leading zero only when it is a single digit. The system SHALL look up similar past transactions to confirm that the amount is realistic before it creates the transaction. This rule SHALL NOT apply to keyboard input.

#### Scenario: Two-digit fractional part in voice input is treated as decimal amount

- **GIVEN** the user says "apples, bananas twelve fifty-four" and speech-to-text transcribes it as "apples, bananas 12 54"
- **WHEN** the system processes the text as voice input
- **THEN** the transaction is created with amount 12.54

#### Scenario: Single-digit fractional part in voice input is padded and treated as decimal amount

- **GIVEN** the user says "coffee twelve five" and speech-to-text transcribes it as "coffee 12 5"
- **WHEN** the system processes the text as voice input
- **THEN** the transaction is created with amount 12.05

#### Scenario: Keyboard input with two adjacent integers is rejected as multiple amounts

- **GIVEN** the user types "apples, bananas 12 54"
- **WHEN** the system processes the text as keyboard input
- **THEN** no transaction is created
- **AND** the system reports that the text has multiple amounts

### Requirement: Voice Colon-Amount Recognition

When voice input contains one or two digits, a colon, and one or two digits, the system SHALL interpret them as a decimal amount: the whole part is before the colon and the fractional part is after it. When the wording explicitly frames the colon string as a clock time (for example, "at 12:34", "around 7:30", "by 18:00"), the system SHALL treat it as a time and not as an amount. This rule SHALL NOT apply to keyboard input.

#### Scenario: Bare colon string is recorded as a decimal amount

- **GIVEN** the user says "eleven twenty three" and speech-to-text transcribes it as "11:23"
- **WHEN** the system processes the text as voice input
- **THEN** the transaction is created with amount 11.23

#### Scenario: Colon amount in mixed text is recorded as a decimal

- **GIVEN** speech-to-text transcribes the speech as "groceries 7:50"
- **WHEN** the system processes the text as voice input
- **THEN** the transaction is created with amount 7.50 and a description derived from the remaining wording

#### Scenario: Locative "at" near a colon string is recognised as a place reference

- **GIVEN** speech-to-text transcribes the speech as "lunch 11:23 at cafe"
- **WHEN** the system processes the text as voice input
- **THEN** the transaction is created with amount 11.23 because "at cafe" identifies a place, not a time

#### Scenario: Time-context wording prevents amount inference from a colon string

- **GIVEN** speech-to-text transcribes the speech as "I brought coffee at 12:34"
- **WHEN** the system processes the text as voice input
- **THEN** the colon string is treated as a time, no amount can be inferred, and no transaction is created

#### Scenario: Amount alongside an explicit time reference

- **GIVEN** speech-to-text transcribes the speech as "transferred 100 at 15:30"
- **WHEN** the system processes the text as voice input
- **THEN** the transaction is created with amount 100 and the colon string is ignored as a time reference

#### Scenario: Keyboard input does not trigger colon-amount recognition

- **GIVEN** the user types "11:23"
- **WHEN** the system processes the text as keyboard input
- **THEN** the system does not interpret the colon string as the amount 11.23
