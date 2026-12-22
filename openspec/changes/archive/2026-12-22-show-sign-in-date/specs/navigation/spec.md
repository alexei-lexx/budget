# Spec Delta

## ADDED Requirements

### Requirement: Sign-In Date in Account Menu

The account menu in the sidebar SHALL show the date when the user last signed in, above the "Sign Out" item. The date SHALL use the same format as transaction dates, the language of the app, and the local time zone of the device. The date SHALL not be selectable as a menu action.

#### Scenario: Account menu shows the sign-in date

- **GIVEN** an authenticated user with the sidebar accessible
- **WHEN** they open the account row's menu
- **THEN** the menu shows "Signed in" and the date of their last sign-in above the "Sign Out" item

#### Scenario: Sign-in date in the current year has no year

- **GIVEN** an authenticated user who signed in during the current year
- **WHEN** they open the account row's menu
- **THEN** the sign-in date shows the month and the day, without the year

#### Scenario: Sign-in date in an earlier year has the year

- **GIVEN** an authenticated user who signed in during an earlier year
- **WHEN** they open the account row's menu
- **THEN** the sign-in date shows the month, the day, and the year

#### Scenario: Sign-in date follows the app language

- **GIVEN** an authenticated user who selected German as the app language
- **WHEN** they open the account row's menu
- **THEN** the label and the date are in German

#### Scenario: Sign-in date is not available

- **GIVEN** an authenticated user whose identity provider does not supply the sign-in time
- **WHEN** they open the account row's menu
- **THEN** the menu does not show a sign-in date
- AND the "Sign Out" item works as before
