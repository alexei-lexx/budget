# Design

## Context

See `proposal.md` for the motivation and the scope.
See the design of `migrate-create-transaction-tools-to-mastra` in the OpenSpec archive for the pattern that this change repeats.

- `toLangChainTool` makes a LangChain tool from a Mastra tool, and the agents already use six tools this way
- `withModelOutput` converts a returned `Result` to `{ data, success: true }` or `{ error, success: false }`, and it does not change other outputs
- Only the six tools of this change still return a `Result`; the subagent tool returns text
- Mastra validates the output of a tool against its output schema, and a validation error reaches the model only as a generic message
- `calculate` returns `Infinity` for `1/0` and `NaN` for `0/0` as a success, and JSON writes both values as `null`
- `sum` calculates with `bignumber`, but `avg` uses plain numbers and can return a floating-point error

A test with the installed versions showed:

- The input schemas of `update_account` and `create_category` give the model the same JSON schema before and after the conversion, including the strict object and the default value
- A Zod number schema rejects `Infinity` and `NaN`
- Both agents pass the typecheck without `withModelOutput`

## Goals / Non-Goals

**Goals:**

- Define the logic of each tool once, for Mastra and for LangChain
- Keep the text that the assistant agent sends to the model the same, except for the `calculate` and `avg` fixes
- Lose no existing test case

**Non-Goals:**

- Changes in `toLangChainTool` or the error middleware
- Better descriptions or input schemas of the tools
- One shared definition with the tools of the MCP server

## Decisions

### 1. Structure

```text
src/
  mastra/
    tools/
      math.ts                adds avg and calculate
      create-account.ts      new
      create-category.ts     new
      update-account.ts      new
      update-category.ts     new
  langchain/
    agents/
      assistant-agent.ts             stops using withModelOutput
      create-transaction-agent.ts    stops using withModelOutput
    tools/
      math.ts                avg and calculate made from the Mastra tools
      create-account.ts      LangChain tool made from the Mastra tool
      create-category.ts     LangChain tool made from the Mastra tool
      update-account.ts      LangChain tool made from the Mastra tool
      update-category.ts     LangChain tool made from the Mastra tool
      with-model-output.ts   deleted, with its test
```

- Each LangChain tool keeps its file, its function name, and its parameters
- Names, descriptions, and input schemas move to the Mastra tools without changes
- The input types, such as `CreateAccountInput`, move with the schemas
- `tool-context.ts` stays, because `agent-context.ts` uses it

### 2. The account and category tools follow the pattern of `create_transaction`

- **User ID**: it comes from the shared `requestContextSchema`, and it is not in the input schema
- **Output**: `toToolOutput` converts the `Result` of the service
- **Output schema**: `toolOutputSchema` with the schema of the DTO

| Tool                                 | Data in the output schema                                           |
| ------------------------------------ | ------------------------------------------------------------------- |
| `create_account`                     | `accountDtoSchema`, extended with the number field `initialBalance` |
| `update_account`                     | `accountDtoSchema`                                                  |
| `create_category`, `update_category` | `categoryDtoSchema`                                                 |

These tools save data before Mastra validates the output.
The DTO schemas are not stricter than the domain, so a saved change cannot cause a validation error.

Alternatives:

- **Add `initialBalance` to `AccountDto`**: rejected, because `get_accounts` and the MCP tools then also return it

### 3. `calculate` returns a failure when the result is not a finite number

The tool checks the result with `Number.isFinite`:

| Expression           | Today                                                        | After this change                                                   |
| -------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------- |
| `(45.8 / 200) * 100` | `{ data: 22.9, success: true }`                              | the same                                                            |
| `1/0`                | `{ data: null, success: true }`                              | `{ error: "Invalid calculation result: Infinity", success: false }` |
| `0/0`                | `{ data: null, success: true }`                              | `{ error: "Invalid calculation result: NaN", success: false }`      |
| `sqrt(-1)`           | `{ error: "Invalid calculation result: i", success: false }` | the same                                                            |
| `x + 1`              | `{ error: "Undefined symbol x", success: false }`            | the same                                                            |

The error text is the one that the tool already uses for other invalid results.

Alternatives:

- **Keep the success with `null`**: rejected, because the output schema must then allow a wrong result, and the model cannot see what went wrong
- **No check in the tool**: rejected, because the output validation then fails, and the model gets only a generic message
- **Separate change for the fix**: rejected, because the new output schema already forces a decision for this case

### 4. `avg` and `calculate` use `toToolOutput`

Both tools can fail, so they keep a `Result` inside the tool and convert it with `toToolOutput`.
Their output schema is `toolOutputSchema(z.number())`.
They have no request context schema, because they read no user data.

`avg` still returns a failure for an empty array.

`avg` calculates with `bignumber`, as `sum` does, and converts the result back to a number:

| Numbers         | Today                 | After this change |
| --------------- | --------------------- | ----------------- |
| `10, 20, 30`    | `20`                  | the same          |
| `0.1, 0.2`      | `0.15000000000000002` | `0.15`            |
| `1.1, 2.2, 3.3` | `2.1999999999999997`  | `2.2`             |

Alternatives:

- **Separate change for the precision fix**: rejected, because it is one line in a tool that this change already moves

### 5. This change deletes `withModelOutput`

After the six tools move, no tool returns a `Result`, so the wrapper has no effect.
The agents then pass their tools directly to `createAgent`.
The wrapper is deleted last, after all six tools have moved, so that each step keeps the output of the agents correct.

The tests of `extractAgentTraceToolResult` use the wrapper only to build a tool message.
They use a tool that returns the plain output object instead.

Alternatives:

- **Keep it until LangChain is removed**: rejected, because it is dead code, and it suggests that a tool can still return a `Result`

### 6. Each existing test case also becomes a test of the Mastra tool

The LangChain tests stay until LangChain is removed, because they prove that the agent gets the same behavior.
The tests of the Mastra tools must contain every case, because the LangChain tests will be deleted.
The only exception is the default `excludeFromReports` of `create_category`.
Zod applies this default, and Mastra types the input after defaults, so a test cannot omit the field without a workaround.
The Mastra test gives `excludeFromReports: false` instead.

| Tool              | Existing cases                                                                                               | New cases                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------ | ------------------------------------------- |
| `avg`             | name, average, empty array                                                                                   | decimal numbers                             |
| `calculate`       | name, expression, result that is not a number, invalid expression                                            | infinite result, result that is `NaN`       |
| `create_account`  | name, default `initialBalance`, given `initialBalance`, invalid user ID, service failure                     | none                                        |
| `update_account`  | name, new name, new currency, both fields, invalid user ID, rejected `initialBalance`, service failure       | none                                        |
| `create_category` | name, output with default `excludeFromReports`, `excludeFromReports: true`, invalid user ID, service failure | none                                        |
| `update_category` | name, `excludeFromReports`, new name, new type, all fields, invalid user ID, service failure                 | unknown input field, as in `update_account` |

Rules for the tests:

- **Mastra tests**: call `tool.execute`; an invalid input or context returns a validation error, and the service is not called
- **LangChain tests**: the expected outputs change from a `Result` to the plain object; the new `avg` and `calculate` cases are also added here, because the agent uses this version
- **Agent tests**: do not change

### 7. The assistant evals run once before the merge

The evals already cover the four account and category tools.
The rule of the earlier tools change applies: a failed case blocks the merge only if a tool throws or returns wrong data.

### 8. Mastra Studio does not get the tools

`src/dependencies/mastra.ts` does not change.
The tools appear in Mastra Studio when the assistant agent moves.
Until then, the unit tests and the assistant evals check them.

Alternatives:

- **Register the six tools directly**: rejected, because the next change removes this code again

## Risks / Trade-offs

- [A description or an input schema changes by mistake, and no test finds it] → The review compares them with the `mastra` branch in the diff
- [Mastra removes an output field that the schema does not have] → The DTO types come from the schemas, and the tests compare the full output, including `initialBalance`
- [A new LangChain tool returns a `Result`, and no wrapper converts it] → Accepted; new tools are Mastra tools
- [Most cases exist in the Mastra tests and in the LangChain tests] → Accepted until LangChain is removed

## Migration Plan

- Deploy the backend in the usual way; the change needs no data migration and no new configuration
- To roll back, revert the change and deploy again

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies; the Mastra tools call only services, and Sheriff already checks `src/mastra/tools`
- **Result Pattern**: complies; the services still return a `Result`, and the tools convert it at the boundary
- **Authentication & Authorization**: complies; the user ID comes only from the request context, and the model cannot see or set it
- **Vendor Independence**: complies; the change adds no cloud service
- **Test Strategy**: complies; each new test file is next to its source file
- **Code Quality Validation**: complies; the full validation pipeline runs before completion
- No violations
