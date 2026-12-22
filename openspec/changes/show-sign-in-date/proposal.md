# Proposal

## Why

The user cannot see when the current session started.
The sign-in date helps the user know how old the session is.

## What Changes

- The account menu in the sidebar shows the date of the last interactive sign-in, above "Sign Out"
- The date uses the same format as transaction dates: short month and day, with the year only when it is not the current year
- The date uses the language of the app and the local time zone of the device
- The menu does not show the sign-in date when the identity provider does not supply it
- The session expiry date is out of scope

## Capabilities

### New Capabilities

None

### Modified Capabilities

- `navigation`: the account menu in the sidebar shows the sign-in date

## Impact

- `frontend/src/App.vue`: new read-only item in the account menu
- `frontend/src/utils/date.ts`: new shared date format function
- `frontend/src/components/transactions/TransactionCard.vue`: uses the shared date format function
- `frontend/src/locales/en.json`, `frontend/src/locales/de.json`: new "Signed in" label
- No backend, GraphQL schema, or infrastructure changes

## Constitution Compliance

- **Vendor Independence**: the sign-in date comes from the standard OIDC `auth_time` claim, so a change of identity provider needs no code change
- **Frontend Code Discipline**: the menu item uses a Vuetify list item, with no custom CSS
- **UI Guidelines**: the menu item works on all screen sizes, like the rest of the account menu
- **Test Strategy**: the shared date format function gets unit tests next to its source file
- **Code Quality Validation**: the change passes tests, typecheck, and lint in `frontend/`
- No violations
