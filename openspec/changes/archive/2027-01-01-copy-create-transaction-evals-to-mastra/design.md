# Design

## Context

See `proposal.md` for the motivation and the success criteria.
All paths below are relative to `backend/`.

- `src/langchain/agents/create-transaction-agent.eval.test.ts` contains the 40 LangChain cases
- `src/mastra/evals/create-transaction-cases.ts` contains the 3 cases that are already in Mastra
- `npm run mastra:evals:dataset` copies the Mastra cases from the code to the dataset `create-transaction`
- The workflow `create-transaction-eval` creates the data of a case and runs the agent
- The input of the workflow has no past transactions, and the workflow always sets `isVoiceInput` to `false`
- `seedDatabase` can already create past transactions

A test with a real dataset, a workflow, and a scorer, but with a fake agent reply, showed:

- Mastra 1.91 throws an error when a case contains `undefined`, in the input and in `groundTruth`
- Mastra checks the input of a workflow against its schema, and rejects a marker object in a text field
- The case works when the input schema restores `undefined` before this check
- With a restored `undefined`, `tool-calls-match` gives 1 when the agent sends no `categoryId`, and 0 when it sends `null` or an ID

## Goals / Non-Goals

**Goals:**

- Keep the names, messages, data, expected values, and criteria of the LangChain cases
- Keep `undefined` and `null` as two different values in a case
- Keep the 3 existing scorers and their scores for the cases that already exist

**Non-Goals:**

- Support for other values that JSON does not have, such as `Date` or `NaN`
- A check of the saved transaction in the database

## Decisions

### 1. The dataset contains a marker for `undefined`

A case in the code contains `undefined`:

```ts
const args = { categoryId: undefined };
```

The dataset contains the marker:

```json
{ "args": { "categoryId": { "$undefined": true } } }
```

The new file `src/mastra/evals/undefined-marker.ts` has two functions, which also go through nested objects and arrays:

- `replaceUndefined` replaces each `undefined` with the marker
- `restoreUndefined` replaces each marker with `undefined`

They run in three places:

```text
case in the code            categoryId: undefined
  |
  |  sync-dataset.ts: replaceUndefined
  v
dataset                     categoryId: { "$undefined": true }
  |
  |  input schema of the workflow: restoreUndefined, for past transactions
  |  schema of tool-calls-match: restoreUndefined, for expected arguments
  v
workflow and scorer         categoryId: undefined
```

- `syncDataset` replaces `undefined` in `input` and `groundTruth` before it compares a case with the dataset, so a second run finds no changes
- The workflow and the scorer call `restoreUndefined` with `z.preprocess`, so it runs before the schema check
- The type `CreateTransactionEvalInput` comes from the schema inside `z.preprocess`, because the input type of `z.preprocess` is `unknown`
- The comparison in `tool-calls-match` does not change
- The other two scorers do not restore `undefined`, because none of their cases needs it in `groundTruth`

**`null` from the agent:** the score is 0 when a case expects `undefined` and the agent sends `null`.
The tool schema does not allow `null`, and the evals must show it if this problem comes back.

Alternatives:

- **The text `"__undefined__"`**: rejected, because it can be real text, and an ID field rejects it
- **`null` in the case**: rejected, because the update tools will use `null` to clear a value, and a case must be able to expect that
- **A list of `{ field, value }` instead of an object**: rejected, because all cases with expected arguments then need a new shape, and a forgotten `value` is not visible
- **A separate list of arguments that the agent must not send**: rejected, because it does not solve the past transactions
- **No random description in the test data**: rejected, because one field then has a different rule from all other fields

### 2. The input gets past transactions and the voice input flag

```ts
{
  message: "sandwich 987",
  isVoiceInput: true,
  world: {
    today: "2000-01-02",
    accounts: [...],
    categories: [...],
    transactions: [...],
  },
}
```

- `world.transactions` is optional, and its fields come from the database schema of a transaction, without `userId` and `createdAtSortable`
- As for accounts and categories, a case sets only the fields that matter, and fakes fill in the rest
- `isVoiceInput` is optional, and its default is `false`, as in the LangChain agent
- `isVoiceInput` is next to `message`, because it describes the message and not the data of the user

### 3. Only 14 cases have a fixed date

The rule of the spike stays: the agent gets the real date, unless the date matters in the case.
The field `today` has the value `2000-01-02`, as in LangChain, in these cases:

- The 7 cases that check the date of the created transaction
- The 8 cases with past transactions, because their dates are relative to `today`

One case is in both groups, so the total is 14.
The function `daysAgo` moves with the cases, as a copy in `create-transaction-cases.ts`, because the LangChain file must not change.

### 4. A temporary script compares the cases

A manual check of 37 cases can miss a mistake.
A temporary script in the `tmp/` folder of the project compares the LangChain cases in `create-transaction-agent.eval.test.ts` with the Mastra cases in `create-transaction-cases.ts`.
It allows only these differences:

- `today` is in 14 Mastra cases, and is outside the cases in LangChain
- `accounts`, `categories`, and `transactions` are in `world` in Mastra
- The 8 cases without a transaction have no expected value in LangChain, and have `forbiddenTools` in Mastra
- The criteria of the judge can have different spaces and line breaks

The script is not part of the change, because the LangChain cases go away in step 14 of the migration plan.

### 5. Unit tests only for code that gives the same result each time

- Unit tests check `undefined-marker.ts`, `sync-dataset.ts`, and `tool-calls-match`
- An experiment with a real model checks the workflow and the cases

## Risks / Trade-offs

- [Mastra runs 5 cases at the same time, and 40 cases can reach a rate limit of the model provider] → The experiment shows it as an error and not as a low score; if it happens, the work stops for a decision
- [Somebody adds `undefined` to a case of a scorer that does not restore it] → The scorer gets the marker object and fails its schema check or gives a wrong score; a search for `restoreUndefined` finds the places that restore it
- [Somebody edits a case in Mastra Studio and removes a marker] → The next run of `npm run mastra:evals:dataset` overwrites the change
- [The agent gives a wrong answer in some runs] → The change reports it, and step 10 of the migration plan measures how often it happens
- [In 26 cases, the two agents get different dates] → Accepted, because the date does not matter in these cases, and the migration plan contains a note for the comparison

## Migration Plan

- No deployment is necessary, because the change affects only local tools
- After the merge, each developer runs `npm run mastra:evals:dataset` once
- To roll back, revert the change and run the same command

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies, because all changes are in `src/mastra/evals/`, which the app does not load
- **Backend Repositories**: complies, because `seedDatabase` writes past transactions only through the repository
- **Authentication & Authorization**: complies, because each case keeps its own user
- **Test Strategy**: complies, because each unit test is next to its source file
- **Code Quality Validation**: complies, because the full validation pipeline runs before completion

No violations.
