# Proposal

## Why

On a screen 600 pixels wide or wider, the Filter button is in the same group as the Add Transaction and Add Transfer buttons at the right edge of the Transactions page header.
The Filter button controls the list, not the creation of records, so it is easy to confuse with the add buttons.
The filter panel opens below the header from the left, so a Filter button at the left edge is closer to the panel that it opens.

## What Changes

- On a screen 600 pixels wide or wider, move the Filter button to the left edge of the Transactions page header
- On a screen 600 pixels wide or wider, keep the Add Transaction and Add Transfer buttons at the right edge of the header
- On a screen narrower than 600 pixels, keep the current layout: all three buttons are icon-only and centered in the header
- Keep the button order, the labels, the icons, the applied-filter badge, and the wrap behavior

## Capabilities

### New Capabilities

None

### Modified Capabilities

- `transactions`: the "Transactions Page Header Buttons" requirement puts the Filter button at the left edge on a screen 600 pixels wide or wider, not at the right edge with the other buttons

## Impact

- Frontend: the page header in `frontend/src/views/Transactions.vue`
- No change to the backend, the GraphQL schema, the locales, or other pages

## Constitution Compliance

- **UI Guidelines**: the phone layout does not change, and the change applies only to a screen 600 pixels wide or wider
- **Frontend Code Discipline**: the layout uses Vuetify utility classes, with no custom CSS
- **Test Strategy**: the frontend is checked manually
- **Violations**: none
