# Proposal

## Why

On the Transactions page, the Filter button stands next to the Add Transaction and Add Transfer buttons on the right side of the header.
The Filter button controls the list, but the add buttons create new records, so the two kinds of action look like one group.

## What Changes

- On screens 600 pixels wide or wider, where the header buttons show labels, put the Filter button at the left edge of the header
- Keep the Add Transaction and Add Transfer buttons at the right edge of the header
- Keep the header on screens narrower than 600 pixels unchanged: the three icon-only buttons stay centered in one group
- Keep the button order and the wrap behavior when the buttons do not fit on one line

## Capabilities

### New Capabilities

None

### Modified Capabilities

- `transactions`: the Filter Panel Access requirement gets a scenario for the left-edge position of the Filter button on screens where the header buttons show labels

## Impact

- Frontend only: `frontend/src/views/Transactions.vue`
- No change to the GraphQL schema, the backend, or the stored data

## Constitution Compliance

- **Frontend Code Discipline**: the layout uses Vuetify utility classes, with no custom CSS
- **UI Guidelines**: the mobile header does not change, and the wider header stays responsive
- **Schema-Driven Development**: not applicable, the API does not change
- **Test Strategy**: frontend tests are optional; the change is a layout change, so visual verification in the running app covers it
- **Violations**: none
