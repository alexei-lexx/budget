# Tasks

All paths are relative to `backend/`.
Run all commands in `backend/`.

Groups 1 and 3 use real models and the local database.
For each model, start Mastra Studio with its ID:

- `gpt-6-luna`: `LANGCHAIN_MODEL_ID=openai:gpt-6-luna npm run mastra:dev`
- `gpt-oss-120b`: `LANGCHAIN_MODEL_ID=bedrock:openai.gpt-oss-120b-1:0 npm run mastra:dev`

"The apples run" means this command:

```bash
npx mastra api --url http://localhost:4105 workflow run start create-transaction-eval '{"inputData":{"message":"bought apples for 10 euro","world":{"accounts":[{"currency":"EUR"}],"categories":[{"type":"EXPENSE","name":"electronics"},{"type":"EXPENSE","name":"household"}]}}}'
```

## 1. Runs before the change

- [x] 1.1 Do the apples run 5 times with `gpt-6-luna`; verify the report shows for each run the `categoryId` of the `create_transaction` call: missing, `null`, or an ID
- [x] 1.2 Do the apples run 5 times with `gpt-oss-120b`; verify the report shows the same data

## 2. Option

- [x] 2.1 In `src/mastra/agents/create-transaction-agent.ts`, add `toolSchemaCompat: false` with the comment from decision 1; verify the existing tests of the agent pass
- [x] 2.2 In `src/mastra/agents/assistant-agent.ts`, add the same option and comment; verify the existing tests of the agent pass

## 3. Runs after the change

If a check in this group fails, stop and ask for a decision.

- [x] 3.1 Do the apples run 5 times with `gpt-6-luna`; verify the provider accepts each request, each `create_transaction` call has no `categoryId`, and each transaction is saved without a category
- [x] 3.2 Do the apples run 5 times with `gpt-oss-120b`; verify the same results as in task 3.1
- [x] 3.3 In Mastra Studio, with Playwright and `gpt-6-luna`, ask the assistant agent to rename an account of a test user; verify the `update_account` call in the trace has no `currency`, and the account has the new name and the same currency
- [x] 3.4 Repeat task 3.3 with `gpt-oss-120b`; verify the same results
- [x] 3.5 In Mastra Studio, with Playwright and `gpt-6-luna`, send "coffee 5 EUR" to the assistant agent in a new thread; verify the local database has exactly one new transaction, and report which optional fields the `agent-create_transaction` call in the trace has
- [x] 3.6 Repeat task 3.5 with `gpt-oss-120b`; verify the same results
- [x] 3.7 Report the results of groups 1 and 3 side by side in `evidence.md`; verify the report shows for each model how many apples runs had a missing `categoryId`, `null`, or an ID before and after the change

## 4. Integration check

- [x] 4.1 Run `npm test`; verify all tests pass
- [x] 4.2 Run `npm run typecheck`; verify it reports no errors
- [x] 4.3 Run `npm run format`; verify it reports no remaining lint issues
- [x] 4.4 Run `npm run depcruise`; verify it reports no dependency violations

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies, because the change is only in outbound adapters
- **Vendor Independence**: complies, because the tool schemas do not depend on the model provider
- **Test Strategy**: complies, because the change only sets an option of Mastra, and group 4 runs the existing tests
- **Code Quality Validation**: complies, because group 4 runs the full validation pipeline

No violations.
