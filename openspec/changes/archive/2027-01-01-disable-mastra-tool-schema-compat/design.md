# Design

## Context

See `proposal.md` for the motivation and the success criteria.
All paths below are relative to `backend/`.

Mastra creates a JSON schema from the Zod schema of each tool and sends it to the model.
For OpenAI models, and also for `gpt-oss-120b` on Bedrock, Mastra 1.91 then changes this JSON schema.
A check of the agents with a fake model that has the name of an OpenAI model showed these required fields:

| Tool                       | Required in Zod                       | Required for the model                        |
| -------------------------- | ------------------------------------- | --------------------------------------------- |
| `create_transaction`       | `accountId`, `amount`, `date`, `type` | Also `categoryId` and `description`           |
| `update_account`           | `id`                                  | Also `name` and `currency`                    |
| `agent-create_transaction` | `prompt`                              | Also 7 fields, such as `threadId`, `maxSteps` |

Mastra creates the last tool itself, because the create-transaction agent is a subagent of the assistant agent.

More facts from the checks:

- The requests to OpenAI have `strict: false`, so OpenAI does not demand that all fields are required
- The LangChain agents use the same tools, and their optional fields stay optional
- None of the project tool schemas has a part that OpenAI rejects without strict mode, according to the list in the Mastra pull request [#33597](https://github.com/mastra-ai/mastra/pull/33597)
- The same pull request fixes the problem in Mastra 1.92, which has only alpha versions now

## Goals / Non-Goals

**Goals:**

- The model sees the same optional fields as the Zod schemas define
- The fix is easy to remove after the update to Mastra 1.92

**Non-Goals:**

- A guarantee that the model never sends `null` for an optional field, because without strict mode the model can still make mistakes
- Strict mode for the project tools

## Decisions

### 1. The option is on the agents

Both agents get the option next to the model:

```ts
model,
// Mastra 1.91 makes optional tool fields required for OpenAI models.
// TODO: Remove this option after the update to Mastra 1.92.
toolSchemaCompat: false,
```

Alternatives:

- **`strict: false` on each tool**: rejected, because each new tool needs it, and it cannot change the subagent tool that Mastra creates
- **Required fields with `null` in the project schemas**: rejected, because the model must then still send each field and can invent a value
- **The alpha version of Mastra 1.92**: rejected, because an alpha version can have other errors
- **No change until Mastra 1.92**: rejected, because the release date is not known, and the evals need the fix now

### 2. No new unit tests

Runs with real models check the option, as decision 3 describes.
A unit test with a fake model can only check the tool schemas that Mastra creates.
Such a test checks Mastra and not the project code, and it depends on which fields of a tool are optional.

### 3. Real models check the result before and after the change

A fake model cannot show what a real model sends, or whether the provider accepts the schemas.
So the existing workflow `create-transaction-eval` runs in Mastra Studio with `gpt-6-luna` and `gpt-oss-120b`.
The message is "bought apples for 10 euro", and the user has only the categories "electronics" and "household".
Each model runs 5 times before the change and 5 times after it, because one run can be an exception.
The results of these runs go into `evidence.md`.

## Risks / Trade-offs

- [Bedrock rejects a schema that Mastra does not change, because the tests of Mastra did not use Bedrock] → The runs with `gpt-oss-120b` show it, and the work stops for a new decision
- [A model still sends `null` or an invented value] → The report of the runs contains the number of these calls
- [The model breaks a rule of a field more often, because Mastra no longer adds the rule to the description] → Mastra still checks each call, and the model gets an error and tries again
- [Somebody sets `strict: true` on a tool, and OpenAI then rejects its optional fields] → The comment next to the option explains its purpose
- [Somebody changes to a Claude, Gemini, DeepSeek, or Llama model, which rejects a part of a schema] → Each new model needs a run of the evals
- [Somebody removes the option too early, and no unit test fails] → The comment explains the option, and the evals of the next step show wrong values
- [The option stays after the update to Mastra 1.92] → The comment and the migration plan contain the step that removes it

## Migration Plan

- No deployment is necessary, because only Mastra Studio uses the Mastra agents
- To roll back, remove the option from both agents

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies, because the change is only in outbound adapters
- **Vendor Independence**: complies, because the tool schemas do not depend on the model provider
- **Test Strategy**: complies, because the change only sets an option of Mastra, and the existing tests must pass
- **Code Quality Validation**: complies, because the full validation pipeline runs before completion

No violations.
