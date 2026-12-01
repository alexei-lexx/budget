# Tasks

## 1. Filter Button Placement

- [x] 1.1 In `frontend/src/views/Transactions.vue`, let the header button group fill the header width from 600 pixels, and push the labelled Filter button to the left edge with Vuetify utility classes; verify that the icon-only buttons for screens narrower than 600 pixels keep their classes

## 2. Validation

- [x] 2.1 Run `npm test`, `npm run typecheck`, and `npm run format` in `frontend/`, and verify that all pass with no ESLint issues
- [x] 2.2 In the running app, open the Transactions page at widths of 1280, 700, and 390 pixels, and verify the spec scenarios: the Filter button is at the left edge and the add buttons are at the right edge at 1280 and 700 pixels, and the three icon-only buttons are centered together at 390 pixels
- [x] 2.3 In the running app, apply a filter and verify that the dot badge on the Filter button shows at the left edge, then open and close the filter panel with the Filter button

## Constitution Compliance

- **Test Strategy**: no automated test, because frontend tests are optional and the change is a layout change; group 2 verifies it visually in the running app
- **Frontend Code Discipline**: the placement uses Vuetify utility classes only
- **Code Quality Validation**: task 2.1 runs the full suite, typecheck, and format in the required order
- **Violations**: none

## Workflow follow-up

- Archive the change after verification
