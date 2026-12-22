# Tasks

## 1. Shared Date Format

- [x] 1.1 Write failing tests for `formatShortDate` in `frontend/src/utils/date.test.ts` (current year without year, earlier year with year, en-US and de-DE locales) and verify they fail
- [x] 1.2 Implement `formatShortDate(date, locale)` in `frontend/src/utils/date.ts` with the logic from `TransactionCard.vue` and verify the new tests pass
- [x] 1.3 Replace the inline date format in `frontend/src/components/transactions/TransactionCard.vue` with `formatShortDate` and verify transaction dates look the same in the dev app

## 2. Sign-In Time in Auth State

- [x] 2.1 Set `filterProtocolClaims` in `frontend/src/plugins/auth.ts` to the default list without `auth_time` and verify `user.profile.auth_time` is present after sign-in
- [x] 2.2 Add the computed `signedInAt: Date | null` to `useAuth()` in `frontend/src/composables/useAuth.ts` and verify `npm run typecheck` passes in `frontend/`
- [x] 2.3 Write unit tests for `signedInAt` in `frontend/src/composables/useAuth.test.ts` (date from `auth_time`, `null` without `auth_time`, `null` without a user) and verify they pass

## 3. Account Menu Item

- [x] 3.1 Add `nav.signedIn` to `frontend/src/locales/en.json` (`Signed in on {date}`) and `frontend/src/locales/de.json` (`Angemeldet am {date}`) and verify both files parse
- [x] 3.2 Add a read-only `v-list-item` with the `text-medium-emphasis` class above "Sign Out" in `frontend/src/App.vue`, shown only when `signedInAt` is not `null` and "Sign Out" is shown, and verify in the dev app that it shows the sign-in date in English and German and has no click action

## 4. Validation

- [x] 4.1 Run `npm test`, `npm run typecheck`, and `npm run format` in `frontend/` and verify all pass

## Constitution Compliance

- **Vendor Independence**: the sign-in time comes from the standard OIDC `auth_time` claim
- **Frontend Code Discipline**: the menu item is a Vuetify `v-list-item` with a Vuetify utility class, with no custom CSS
- **Test Strategy**: `formatShortDate` and `signedInAt` get unit tests next to their source files; the UI is checked manually in the dev app
- **Code Quality Validation**: task 4.1 runs the full validation pipeline
- No violations
