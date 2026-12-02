# Spec Delta

## MODIFIED Requirements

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

#### Scenario: Header buttons are right-aligned on wider screens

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
