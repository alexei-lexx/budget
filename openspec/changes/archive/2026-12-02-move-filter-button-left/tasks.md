# Tasks

## 1. Header Layout

- [x] 1.1 In `frontend/src/views/Transactions.vue`, add `flex-sm-grow-1` to the inner `div` of the page header and `me-sm-auto` to the `v-badge` of the labeled Filter button; verify with `npm run typecheck` in `frontend/`

## 2. Validation

- [x] 2.1 Run `npm test`, `npm run typecheck`, and `npm run format` in `frontend/`, and verify that all pass with no ESLint issues
- [x] 2.2 In the running app at a width of 1280 px, open the Transactions page and verify the spec scenarios: the labeled Filter button is at the left edge of the header, and the Add Transaction and Add Transfer buttons are at the right edge; apply a filter and verify that the Filter button shows the badge dot
- [x] 2.3 In the running app at a width of 600 px, verify that the three labeled buttons are on one line, with Filter at the left edge and the add buttons at the right edge
- [x] 2.4 In the running app at a phone width of 360 px, verify that the three icon-only buttons are centered in the header in the order Filter, Add Transaction, Add Transfer, as before the change

## Constitution Compliance

- **Test Strategy**: the change is a frontend layout change in a view with no component tests, so it is checked manually; no backend code changes, so no backend tests apply
- **Frontend Code Discipline**: task 1.1 adds two Vuetify utility classes, with no custom CSS
- **UI Guidelines**: task 2.4 checks that the phone layout does not change
- **Code Quality Validation**: task 2.1 runs the test suite, typecheck, and format in `frontend/`
- **Violations**: none

## Workflow follow-up

- After archive, in `openspec/specs/transactions/spec.md`, rename the scenario "Header buttons are right-aligned on wider screens" to "Filter button is left-aligned and add buttons are right-aligned on wider screens"; OpenSpec cannot rename a scenario in a MODIFIED delta
