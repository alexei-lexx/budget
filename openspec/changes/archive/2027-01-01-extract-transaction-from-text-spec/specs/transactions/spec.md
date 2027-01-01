# Spec Delta

## ADDED Requirements

### Requirement: Transaction Creation from Text Input

The system SHALL provide a text input field on the Transactions page that accepts free-text descriptions and uses AI inference to create transactions, showing a loading state during inference and displaying errors when required fields cannot be resolved. The system SHALL create the transaction by the rules in the Transaction from Text domain.

#### Scenario: User creates a transaction from natural language

- **GIVEN** the user types "spent 45 euro at rewe yesterday" into the input and submits
- **WHEN** the system processes the input
- **THEN** a transaction is created
- **AND** the transaction appears at the top of the list and the input field is cleared

#### Scenario: Failed creation results in an error with preserved input

- **GIVEN** the user submits text
- **WHEN** the system cannot create a transaction from the text, for example because the amount is missing
- **THEN** an error message is displayed and the input text is preserved unchanged

#### Scenario: Loading state is shown during inference

- **GIVEN** the user submits valid input
- **WHEN** the AI inference is in progress
- **THEN** the input field and submit button are disabled and a loading indicator is shown

#### Scenario: Empty input is blocked before reaching the AI service

- **GIVEN** the input field is empty or contains only whitespace
- **WHEN** the user attempts to submit
- **THEN** submission is prevented client-side without invoking the AI service

### Requirement: Voice Input on the Transactions Page

The system SHALL provide a mic button inside the natural language text input area that captures speech via the browser's Web Speech API and auto-submits the transcript with a voice origin flag. The mic button SHALL only appear on devices where the Web Speech API is supported. Speech recognition SHALL use the user's saved voice input language when set, falling back to the browser's default language when not set.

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

## REMOVED Requirements

### Requirement: Natural Language Transaction Creation

**Reason**: The requirement mixed page behavior with inference rules.

**Migration**: See "Transaction Creation from Text Input" in this spec for the page behavior. See "Transaction Inference from Text", "One Transaction per Description", and "Amount Breakdown in Text" in the `transaction-from-text` spec for the rules. The behavior does not change.

### Requirement: Voice Input for Natural Language Transaction Creation

**Reason**: The requirement mixed page behavior with inference rules.

**Migration**: See "Voice Input on the Transactions Page" in this spec for the page behavior. See "Voice Amount Validation" in the `transaction-from-text` spec for the rules. The behavior does not change.

### Requirement: Amount Breakdown in Natural Language Input

**Reason**: The rule applies to each page and chat that creates a transaction from text, not only to the Transactions page.

**Migration**: See "Amount Breakdown in Text" in the `transaction-from-text` spec. The behavior does not change.

### Requirement: Category Inference from Transaction History

**Reason**: The rule applies to each page and chat that creates a transaction from text, not only to the Transactions page.

**Migration**: See "Category Inference from Transaction History" in the `transaction-from-text` spec. The behavior does not change.

### Requirement: Recurring Transaction Inference from History

**Reason**: The rule applies to each page and chat that creates a transaction from text, not only to the Transactions page.

**Migration**: See "Recurring Transaction Inference from History" in the `transaction-from-text` spec. The behavior does not change.

### Requirement: Voice Space-Separated Amount Recognition

**Reason**: The rule applies to each page and chat that creates a transaction from text, not only to the Transactions page.

**Migration**: See "Voice Space-Separated Amount Recognition" in the `transaction-from-text` spec. The behavior does not change.

### Requirement: Voice Colon-Amount Recognition

**Reason**: The rule applies to each page and chat that creates a transaction from text, not only to the Transactions page.

**Migration**: See "Voice Colon-Amount Recognition" in the `transaction-from-text` spec. The behavior does not change.
