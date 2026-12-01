# Spec Delta

## ADDED Requirements

### Requirement: Filter Button Position in the Header

On screens where the Transactions page header buttons show labels, the system SHALL place the Filter button at the left edge of the header and the "Add Transaction" and "Add Transfer" buttons at the right edge. On screens where the header buttons are icon-only, the system SHALL keep the three buttons together in one centered group.

#### Scenario: Filter button is at the left edge when the buttons show labels

- **GIVEN** the user is on a screen 600 pixels wide or wider
- **WHEN** the user views the Transactions page header
- **THEN** the Filter button is at the left edge of the header
- **AND** the Add Transaction and Add Transfer buttons are at the right edge of the header

#### Scenario: Header buttons stay grouped on mobile

- **GIVEN** the user is on a screen narrower than 600 pixels
- **WHEN** the user views the Transactions page header
- **THEN** the Filter, Add Transaction, and Add Transfer buttons are centered together in one group
