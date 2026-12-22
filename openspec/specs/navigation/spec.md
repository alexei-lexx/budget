# Navigation Specification

## Purpose

This domain covers application-level navigation and the global UI shell: authentication-aware routing, the sidebar navigation menu, sign-out placement, and form interaction patterns including autofocus and keyboard dismissal.

## Requirements

### Requirement: Authentication-Aware Routing

The system SHALL redirect authenticated users to the transactions page when they access the application root, and redirect unauthenticated users to the sign-in page.

#### Scenario: Authenticated user at root is redirected to transactions

- **GIVEN** an authenticated user
- **WHEN** they open the application root URL
- **THEN** they are automatically redirected to the transactions page

#### Scenario: Unauthenticated user sees the sign-in page

- **GIVEN** an unauthenticated user
- **WHEN** they open the application
- **THEN** they see the sign-in page

#### Scenario: Session-expired user is returned to sign-in

- **GIVEN** a user whose authentication session has expired
- **WHEN** they attempt to access a protected page
- **THEN** they are redirected to the sign-in page

### Requirement: Section Navigation

The system SHALL provide a navigation menu with items in this order: Transactions, Accounts, Categories, Expense Breakdown, Expense Trends, Assistant, Settings.

#### Scenario: User navigates to a section via menu

- **GIVEN** an authenticated user on any page
- **WHEN** they click a section in the navigation menu
- **THEN** they are taken to that section's page without a full page reload

#### Scenario: Navigation menu items appear in the specified order

- **GIVEN** an authenticated user viewing the navigation menu
- **WHEN** they look at the menu items
- **THEN** the items appear in order: Transactions, Accounts, Categories, Expense Breakdown, Expense Trends, Assistant, Settings

### Requirement: Account Menu in Sidebar

The system SHALL display an account row in the sidebar. The account row SHALL show the signed-in user's email. The account row SHALL be in a consistently discoverable location, accessible on all screen sizes. Activating the account row SHALL open a menu containing a "Sign Out" item. The account row SHALL display a dropdown indicator icon showing that activating it opens a menu.

#### Scenario: User signs out from the account menu

- **GIVEN** an authenticated user with the sidebar accessible
- **WHEN** they open the account row's menu and select "Sign Out"
- **THEN** their session is cleared, all authentication tokens are removed, and they are redirected to the sign-in page

#### Scenario: Account menu is accessible on all screen sizes

- **GIVEN** an authenticated user on mobile, tablet, or desktop
- **WHEN** they access the sidebar
- **THEN** the account row is visible, and opening it shows a working "Sign Out" option

#### Scenario: Account row shows the signed-in user's email

- **GIVEN** an authenticated user with the sidebar accessible
- **WHEN** they view the sidebar
- **THEN** their email is displayed in the account row

#### Scenario: User's email is no longer shown in the app bar

- **GIVEN** an authenticated user
- **WHEN** they view the top app bar
- **THEN** their email is not displayed there

#### Scenario: Account row indicates it opens a menu

- **GIVEN** an authenticated user with the sidebar accessible
- **WHEN** they view the account row
- **THEN** the row displays a dropdown indicator icon showing that activating it opens a menu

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

### Requirement: App Bar Title

The system SHALL show the current page's title in the top app bar. The app bar SHALL be the only place a page's title appears; pages SHALL NOT repeat their own title in the page body.

#### Scenario: Desktop shows app name and page title

- **WHEN** a user views any page on a screen with the sidebar permanently visible
- **THEN** the app bar shows the app name followed by the current page's title

#### Scenario: Mobile and tablet show only the page title

- **WHEN** a user views any page on a screen with the sidebar hidden by default
- **THEN** the app bar shows only the current page's title, without the app name

#### Scenario: Sign-in page has a title like any other page

- **WHEN** an unauthenticated user views the sign-in page
- **THEN** the app bar shows the sign-in page's title, following the same rules as every other page

#### Scenario: Page title is not duplicated in the page body

- **WHEN** a user views any page
- **THEN** the page's title appears only in the app bar, not again in the page content

### Requirement: Form Autofocus

The system SHALL automatically focus the first input field when any form (Account, Category, Transaction, or Transfer) is opened.

#### Scenario: First input field is focused on form open

- **GIVEN** a form is opened
- **WHEN** the form appears
- **THEN** the first input field is automatically focused and ready for keyboard input

### Requirement: Escape Key Dismissal

The system SHALL close any open form and return to the previous view when the user presses the Escape key.

#### Scenario: Escape key closes the form without saving

- **GIVEN** a form is open with focus
- **WHEN** the user presses Escape
- **THEN** the form closes and the previous view is restored without saving changes

### Requirement: Empty State Display

The system SHALL display appropriate empty state messages when a list or report contains no data.

#### Scenario: Empty accounts list shows a message

- **GIVEN** a user with no accounts
- **WHEN** they view the Accounts page
- **THEN** an appropriate empty state message is displayed

#### Scenario: Empty transaction list shows a message

- **GIVEN** a user with no transactions, or no transactions matching the active filters
- **WHEN** they view the Transactions page
- **THEN** an appropriate empty state or "No transactions found" message is displayed
