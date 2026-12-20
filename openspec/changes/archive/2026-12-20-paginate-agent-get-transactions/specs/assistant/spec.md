# Spec Delta

## MODIFIED Requirements

### Requirement: AI-Powered Financial Analysis

The system SHALL use an AI agent with access to the user's accounts, categories, and transactions to answer the question. The agent SHALL infer the relevant date range from the question when querying transactions, defaulting to the current month when no time period is specified. When the agent assumes a time period, it SHALL state it in the answer. The agent MAY perform sum, average, and arithmetic calculations.

#### Scenario: Agent infers the date range from the question

- **GIVEN** the user asks a question with a time reference (e.g. "What did I spend on food last month?")
- **WHEN** the AI agent processes the question
- **THEN** it determines the appropriate date range from the question and queries matching transactions

#### Scenario: Agent defaults to current month when no time period is specified

- **GIVEN** the user asks a question with no time reference (e.g. "What did I spend the most on?")
- **WHEN** the AI agent processes the question
- **THEN** it uses the current month as the date range

#### Scenario: Agent states the assumed date range in the answer

- **GIVEN** the agent assumed a time period because the question did not specify one
- **WHEN** the answer is returned
- **THEN** the answer includes the date range the agent assumed

#### Scenario: Agent retrieves data and answers the question

- **GIVEN** the user asks "What did I spend on food last month?"
- **WHEN** the AI agent processes the question
- **THEN** it queries the relevant transactions and returns a plain-text answer summarising the result

#### Scenario: Agent can access both active and archived accounts and categories

- **GIVEN** the user has archived accounts or categories that have associated transactions
- **WHEN** the AI agent retrieves data to answer a question
- **THEN** it can access archived entities to ensure complete and accurate answers
