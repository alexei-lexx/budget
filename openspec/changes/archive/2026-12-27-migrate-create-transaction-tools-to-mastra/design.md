# Design

## Context

See `proposal.md` for the motivation and the scope.
See the design of `set-up-mastra` in the OpenSpec archive for the pattern that this change repeats.

- `get_accounts` is already a Mastra tool, and `toLangChainTool` converts it for the LangChain agents
- `createTool` wraps the `execute` function of a tool: each call validates the request context, the input, and the output, and Mastra returns a validation error as normal output
- `toLangChainTool` throws these validation errors, and `toolErrorMiddleware` hides the details from the model
- `withModelOutput` stays in the agents for the LangChain tools that still return a `Result`, and it does not change an output that is already plain
- The agent evals call a real model, so a case can fail without a code change

## Goals / Non-Goals

**Goals:**

- Define the logic of each tool once, for Mastra and for LangChain
- Keep the text that the LangChain agents send to the model the same
- Lose no existing test case
- Separate eval failures that the code causes from eval failures that the model causes

**Non-Goals:**

- Changes in `toLangChainTool`, `withModelOutput`, or the error middleware
- One shared definition with the tools of the MCP server

## Decisions

### 1. Structure

```text
src/
  dependencies/
    mastra.ts                      registers the five new tools
  mastra/
    tools/
      request-context.ts           shared schema of the request context
      get-accounts.ts              uses the shared schema
      get-categories.ts            new
      get-transactions.ts          new
      aggregate-transactions.ts    new
      create-transaction.ts        new
      math.ts                      new, only sum
  langchain/
    tools/
      get-categories.ts            LangChain tool made from the Mastra tool
      get-transactions.ts          LangChain tool made from the Mastra tool
      aggregate-transactions.ts    LangChain tool made from the Mastra tool
      create-transaction.ts        LangChain tool made from the Mastra tool
      math.ts                      sum made from the Mastra tool; avg and calculate do not change
  agent-dtos/
    category-dto.ts                adds a Zod schema
    transaction-dto.ts             adds a Zod schema
    transaction-connection-dto.ts  adds a Zod schema
```

Each LangChain tool keeps its file, its function name, and its parameters, so the agents do not change.
The Mastra functions take the same parameters as the LangChain functions.

### 2. The tools share one request context schema

`request-context.ts` contains the schema with `userId`, which `get-accounts.ts` defines today.
All tools that read user data use it.
`get_categories` extends it with `today`, because the service needs the current date to find keywords.
`sum` has no request context schema, because it reads no user data.

The user ID stays out of each input schema, so the model cannot see or set it.

Alternatives:

- **Define the schema in each tool**: rejected, because five copies of a security rule can become different
- **Put `today` in the shared schema**: rejected, because each tool would then fail without a date that it does not use
- **Use `toolContextSchema` from `src/langchain/tools`**: rejected, because the Mastra tools must not depend on code that the project will delete

### 3. The type of each DTO comes from its schema

`CategoryDto`, `TransactionDto`, and `TransactionConnectionDto` become `z.infer` types, as `AccountDto` is today.
The fields do not change.
Each schema keeps the field order of its DTO function, because Zod writes the fields in the order of the schema.
The order does not matter to the model, but an agent test checks the exact text.

IDs and dates are `z.string()`, not `z.uuid()` or `z.iso.date()`.
The domain entities already check these values.
A stricter output schema can only turn a correct result into an error, see decision 6.

Alternatives:

- **Keep the interfaces and check the schemas with `z.toZod`**: rejected, because the fields are then defined twice

### 4. `aggregate_transactions` checks its schema against the type of the service

This tool returns `AggregateTransactionsItem` from the service port and has no DTO.
A port cannot get its type from the schema of a tool, so the tool file defines the schema and checks it with `z.toZod<AggregateTransactionsItem>()`.
The ID fields use `z.string().transform(toId)`, because the port uses the type `Id`.

Without `z.toZod`, a field that is missing from the schema causes no type error, and Mastra removes the field from the output silently.

Alternatives:

- **Plain schema without `z.toZod`**: rejected, because only tests can then find a missing field
- **New DTO in `src/agent-dtos`**: rejected, because agent DTOs can import only the domain, not the port, and the item needs no mapping

### 5. `sum` returns its success output directly

`sum` cannot fail, so it does not use `Result` or `toToolOutput`:

- **Output**: `{ data, success: true }`
- **Output schema**: only the success outcome, without `toolOutputSchema`

The model gets the same text as before.
The tools that call a service can fail, so they convert the `Result` with `toToolOutput`, as `get_accounts` does.

Alternatives:

- **Use `toToolOutput(Result.succeed(...))`**: rejected, because it makes a `Result` only to remove it, and the output schema then describes a failure that cannot occur

### 6. An output error must not hide a saved transaction

Mastra validates the output after the tool runs.
If the output of `create_transaction` does not match its schema, the transaction is already saved, but the model gets an error.
Three measures prevent this:

- The output schema is not stricter than the domain, as decision 3 describes
- The type of the DTO comes from the schema, so typecheck finds a wrong field type
- Tests return a transaction with all possible optional fields and one without optional fields

The call limit of the agent for `create_transaction` does not change, so the agent cannot save a second transaction after such an error.

### 7. `create_transaction` gets its name as a parameter

The name is a contract between the agent and the service, and `CREATE_TRANSACTION_TOOL_NAME` in the agent port defines it.
Tools cannot import the agent port, so the function keeps the `name` parameter and uses it as the ID of the Mastra tool.
The composition root passes the constant when it registers the tool.

Alternatives:

- **Write the name in the tool file**: rejected, because the name is then defined twice

### 8. Each existing test case also becomes a test of the Mastra tool

The LangChain tests stay, because they prove that the agents get the same behavior.
They will be deleted together with the LangChain tools, so the tests of the Mastra tools must contain every case.

| Tool                     | Existing cases                                                                                                        | New cases                                                                                               |
| ------------------------ | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `get_accounts`           | already in the Mastra test: service input, output, invalid user ID, service failure                                   | name, empty list, invalid scope, active and archived accounts together                                  |
| `get_categories`         | name, service input, output with keywords, empty list, invalid user ID, invalid date, service failure                 | none                                                                                                    |
| `get_transactions`       | name, first page, all filters, output, invalid user ID, empty `after`, service failure, thrown error                  | page with a transfer, empty page without `endCursor`                                                    |
| `aggregate_transactions` | name, service input, omitted optional fields, `includeUncategorized: false`, output, invalid user ID, service failure | one item for each `groupBy` value, including `categoryId: null`                                         |
| `create_transaction`     | name, invalid user ID, service input and output                                                                       | service failure, invalid input, transaction with all possible optional fields, transaction without them |
| `sum`                    | name, sum, empty array, decimal numbers, no floating-point error                                                      | none                                                                                                    |

Rules for the tests:

- **Mastra tests**: call `tool.execute`; an invalid input or context returns a validation error, and the service is not called
- **LangChain tests**: the expected outputs change from a `Result` to the plain object; nothing else changes
- **Missing `create_transaction` cases**: service failure and invalid input are first added to the LangChain test, before the tool changes, so they describe the current behavior
- **Agent tests**: do not change

There are no separate tests that an output matches `outputSchema`.
`tool.execute` already validates the output, so a wrong output makes the normal test fail.
The new cases with optional and `null` fields are necessary, because the validation checks only the values that a test returns.

### 9. An eval failure blocks the merge only if the code causes it

The evals run once before the merge.
For each failed case, the trace shows the cause:

- **Code**: a tool throws or returns wrong data; this must be fixed
- **Model**: the tools return correct data, but the model or the judge makes a mistake; this does not block the merge

Alternatives:

- **All evals must pass**: rejected, because a case can fail without a code change

### 10. Mastra Studio shows the new tools

`resolveMastra` registers the five tools next to `get_accounts`.
The README describes that `get_categories` also needs `today` in "Request context".

## Risks / Trade-offs

- [The output of `create_transaction` does not match its schema after the transaction is saved] → Decision 6
- [Mastra removes an output field that the schema does not have] → Inferred DTO types, `z.toZod` for `aggregate_transactions`, and tests with all optional fields
- [Mastra shows no type for `accountId` and `categoryId` in the output schema of `aggregate_transactions`, because JSON Schema cannot describe the result of a transform] → Accepted; the data does not change, and the LangChain agents do not use the output schema
- [A developer creates a transaction in Mastra Studio by mistake] → Accepted; Mastra Studio uses the database from the local `.env`
- [Most cases exist in the Mastra tests and in the LangChain tests] → Accepted until LangChain is removed
- [A tool description or input schema changes by mistake, and no test finds it] → The review compares them with the `mastra` branch in the diff

## Migration Plan

- Deploy the backend in the usual way; the change needs no data migration and no new configuration
- To roll back, revert the change and deploy again

## Constitution Compliance

- **Backend Hexagonal Architecture**: complies; the Mastra tools call only services, the composition root connects them, and Sheriff already checks `src/mastra/tools`
- **Result Pattern**: complies; the services still return a `Result`, and the tools convert it at the boundary; `sum` is not a service or an external integration
- **Authentication & Authorization**: complies; in production, the user ID comes only from the authenticated user, and the model cannot set it
- **Vendor Independence**: complies; the change adds no cloud service
- **Test Strategy**: complies; each new test file is next to its source file
- **Code Quality Validation**: complies; the full validation pipeline runs before completion
- No violations
