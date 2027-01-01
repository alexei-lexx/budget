# Evidence

## Create-transaction agent

Message: "bought apples for 10 euro".
Categories of the user: "electronics" and "household".
Correct result: no category.

| Model          | Agent                             | Runs | `categoryId` from the model               | Saved category                          |
| -------------- | --------------------------------- | ---- | ----------------------------------------- | --------------------------------------- |
| `gpt-6-luna`   | Without `toolSchemaCompat: false` | 5    | `null`                                    | None                                    |
| `gpt-6-luna`   | With `toolSchemaCompat: false`    | 5    | Not sent                                  | None                                    |
| `gpt-oss-120b` | Without `toolSchemaCompat: false` | 5    | `null` in 3 runs, **household** in 2 runs | None in 3 runs, **household** in 2 runs |
| `gpt-oss-120b` | With `toolSchemaCompat: false`    | 5    | Not sent                                  | None                                    |

OpenAI and Bedrock accepted all requests.

## Assistant agent

All runs are with `toolSchemaCompat: false`, one run for each row.

### Rename an account

Message: "Rename my account Money Market Account to Holiday Fund".
Correct result: a new name and the same currency.

| Model          | Fields of `update_account` from the model | Saved account               |
| -------------- | ----------------------------------------- | --------------------------- |
| `gpt-6-luna`   | `id`, `name`                              | Holiday Fund, EUR as before |
| `gpt-oss-120b` | `id`, `name`                              | Holiday Fund, EUR as before |

### Create a transaction through the subagent

Message: "coffee 5 EUR".
Correct result: exactly one new transaction.

| Model          | Fields of `agent-create_transaction` from the model                | New transactions        |
| -------------- | ------------------------------------------------------------------ | ----------------------- |
| `gpt-6-luna`   | `prompt`                                                           | One, 5 EUR, no category |
| `gpt-oss-120b` | `prompt`, `maxSteps: 5`, and `null` in the other 6 optional fields | One, 5 EUR, no category |

The code replaces `maxSteps` from the model with its own limit, so this value has no effect.
