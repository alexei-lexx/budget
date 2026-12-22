# Design

## Context

- See proposal.md - Why
- The sidebar account menu is in `frontend/src/App.vue`
  - It has one item: "Sign Out"
- `useAuth()` exposes the `oidc-client-ts` user, which keeps the ID token claims in `user.profile`
- The OIDC `auth_time` claim holds the time of the last interactive sign-in, in seconds since the epoch
  - Cognito and Auth0 both supply it
  - A token refresh keeps the original value
- `oidc-client-ts` removes `auth_time` from `user.profile` by default (`filterProtocolClaims: true`)
- `TransactionCard.vue` formats the transaction date inline
  - Short month and day in the app locale
  - The year only when it is not the current year
  - Local time zone of the device

## Goals / Non-Goals

**Goals:**

- Read the sign-in time from the standard OIDC claim, with no provider-specific code
- Use one date format function for transaction dates and the sign-in date

**Non-Goals:**

- Session expiry date
- Time of day in the sign-in date
- Live update of the date while the menu is open

## Decisions

### Keep `auth_time` in the user profile

Set `filterProtocolClaims` in the `UserManager` settings to the default list without `auth_time`:
`["nbf", "jti", "nonce", "acr", "amr", "azp", "at_hash"]`.

Alternatives:

- Decode the ID token in `useAuth()`
  - Rejected: adds JWT parsing code that the library already does
- `filterProtocolClaims: false`
  - Rejected: keeps claims that the app does not use

### Expose the sign-in time from `useAuth()`

Add a computed `signedInAt: Date | null` to `useAuth()`, next to `displayName`.
It is `null` when `user.profile.auth_time` is not present.

Alternatives:

- Read `user.profile.auth_time` in `App.vue`
  - Rejected: `useAuth()` already owns the auth state and the derived `displayName`

### Move the date format into a shared function

Add `formatShortDate(date: Date, locale: string): string` to `frontend/src/utils/date.ts`.
Move the logic from `TransactionCard.vue` into it without a change in behavior.
`TransactionCard.vue` and `App.vue` call it.

Alternatives:

- Copy the logic into `App.vue`
  - Rejected: the two formats can drift apart

### Show the date as a read-only menu item

Add a `v-list-item` above "Sign Out", shown only when `signedInAt` is not `null`.
Like "Sign Out", the item is hidden while the auth state or the user loads, so the menu never shows the date without "Sign Out".
The item has no click handler, so Vuetify does not render it as interactive.
The item uses the Vuetify `text-medium-emphasis` class, so it looks different from "Sign Out".
The item has the `mdi-account-clock-outline` icon, so its text lines up with the "Sign Out" text.
The title uses a new `nav.signedIn` translation with a `{date}` parameter, so each language controls the word order.

- English: `Signed in on {date}`
- German: `Angemeldet am {date}`

## Risks / Trade-offs

- [Stored sessions have no `auth_time`, because the library removed it before this change] → The menu hides the date until the next token refresh (at most 1 hour) or the next sign-in
- [An identity provider does not send `auth_time`] → The menu hides the date, as the spec requires
- [The date shows the last interactive sign-in, not the last token refresh] → This is the intended meaning

## Constitution Compliance

- **Vendor Independence**: `auth_time` is a standard OIDC claim, with no provider-specific code
- **Frontend Code Discipline**: a Vuetify `v-list-item` with a Vuetify utility class, with no custom CSS
- **UI Guidelines**: the account menu already works on all screen sizes
- **Test Strategy**: `formatShortDate` gets unit tests in `frontend/src/utils/date.test.ts`
  - `signedInAt` gets unit tests in `frontend/src/composables/useAuth.test.ts`
  - No component tests, because the UI change is small
- **Code Quality Validation**: run tests, typecheck, and format in `frontend/`
- No violations
