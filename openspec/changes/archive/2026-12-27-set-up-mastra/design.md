# Design

## Context

See `proposal.md` for the motivation and the scope.

- Each LangChain agent creates its tools from services, and each tool reads the user ID from the agent context
- A tool returns an Effect `Result`, and `withModelOutput` converts it to `{ data, success }` or `{ error, success }` for the model
- `toolErrorMiddleware` sends input validation errors and bad input errors to the model, and hides and logs all other thrown errors
- In production, `injectRuntimeEnv` loads some environment variables when the Lambda handler runs, after all modules are imported
- The Mastra CLI loads `src/mastra/index.ts` and expects an export with the name `mastra`

## Goals / Non-Goals

**Goals:**

- Define the logic of `get_accounts` once, for Mastra and for LangChain
- Keep the text that the LangChain agents send to the model the same
- Create the Mastra instance in a way that is also correct in production
- Keep Effect types out of the interface between the tool and Mastra
- Keep the code that connects Mastra to LangChain small and easy to delete

**Non-Goals:**

- Use of the Mastra instance in the Lambda functions
- Support in the wrapper for Mastra features that `get_accounts` does not use, such as streaming and approval

## Decisions

### 1. Structure

```text
src/
  dependencies/
    mastra.ts                resolves the Mastra instance
  mastra/
    index.ts                 exports the Mastra instance to the Mastra CLI
    tools/
      get-accounts.ts        Mastra tool with the logic
  langchain/
    tools/
      get-accounts.ts        LangChain tool made from the Mastra tool
      to-langchain-tool.ts   wrapper that converts a Mastra tool
      with-model-output.ts   uses the shared output format
  agent-dtos/
    account-dto.ts           adds a Zod schema for the account DTO
    tool-output.ts           shared output format of agent tools
```

```text
Mastra Studio --> Mastra instance --------------------------+
                                                            +--> Mastra tool --> AccountService
LangChain agents --> LangChain tool --> toLangChainTool() --+
```

The two agents do not change, because the LangChain tool keeps its file and its function name.

### 2. The composition root creates the Mastra instance on the first call

```ts
// src/dependencies/mastra.ts
export const resolveMastra = createSingleton(
  () =>
    new Mastra({
      tools: { get_accounts: createGetAccountsTool(resolveAccountService()) },
    }),
);

// src/mastra/index.ts
export const mastra = resolveMastra();
```

- **Production**: an import of `src/dependencies/mastra.ts` reads no environment variables, so a handler can call `resolveMastra()` after `injectRuntimeEnv`, as it does for the other resolvers
- **Mastra CLI**: `dotenvx` loads `.env` before the process starts, so `src/mastra/index.ts` can create the instance during import

The instance registers the tool directly only because no Mastra agent exists yet.
When an agent gets the tool, the instance registers the agent instead, and Mastra Studio still shows the tool.

Sheriff gives tags to folders:

- `src/mastra` gets `type:entry-point`, so agents, services, and the composition root cannot import `index.ts` and create the instance too early
- `src/mastra/tools` gets `type:inbound-adapter:agent`, the same tag as the LangChain tools
- `index.ts` stays the only file directly in `src/mastra`, and each new subfolder needs its own tag

Alternatives:

- **Create the instance and connect the services in `src/mastra/index.ts`**: rejected, because the constitution puts this work in `src/dependencies`, and an import from production code would read the environment variables too early
- **Asynchronous resolver, as for the LangChain agents**: rejected, because nothing in the creation of the instance is asynchronous

### 3. The tool gets the user ID from the request context

The tool declares `userId` in `requestContextSchema`, not in `inputSchema`.
The model therefore cannot see or set the user ID.

- **LangChain agents**: the wrapper passes the agent context, which holds the ID of the authenticated user
- **Mastra Studio**: the developer enters `{ "userId": "..." }` in "Request context" on the Playground tab of the tool

Alternatives:

- **User ID in the input schema**: rejected, because the model could then ask for the data of another user

### 4. The tool returns plain data

`toToolOutput` converts the `Result` of the service to a plain object at the end of `execute`:

- **Success**: `{ data, success: true }`
- **Failure**: `{ error, success: false }`

This is the format that `withModelOutput` makes today.
The conversion moves from `with-model-output.ts` to `src/agent-dtos/tool-output.ts`, so both frameworks use one definition.

`toolOutputSchema`, in the same file, makes the `outputSchema` of a tool from the schema of its data.
It describes both outcomes, because Mastra replaces an output that does not match the schema with a validation error.
The type `AccountDto` comes from the new `accountDtoSchema`, so the fields are defined once.

Alternatives:

- **Return a `Result`**: rejected, because validation with an object schema makes a plain copy, which is no longer a `Result`, and the schema must then describe internal fields of Effect
- **Return a `Result` and convert it with `toModelOutput`**: rejected, because each tool then needs its own conversion, and the tool cannot have a useful output schema
- **Throw a `ToolError` for a service failure**: rejected, because the model then gets a different format in Mastra than in LangChain, and each error handler must separate safe messages from internal messages

### 5. The model sees expected errors, and internal errors stay hidden

| Error                                    | Mastra tool                       | LangChain agent                                                                  |
| ---------------------------------------- | --------------------------------- | -------------------------------------------------------------------------------- |
| Service failure                          | returns `{ error, success }`      | the model gets the same object as JSON                                           |
| Invalid input                            | does not run                      | LangChain validates the same schema first, so the message is the same            |
| Bad input error, such as an invalid ID   | throws                            | `toolErrorMiddleware` sends the message to the model                             |
| Internal error, such as a database error | throws                            | `toolErrorMiddleware` logs the error and sends a generic message                 |
| Invalid user ID in the context           | Mastra returns a validation error | the wrapper throws it, and `toolErrorMiddleware` handles it as an internal error |

The tool does not catch errors.
`toolErrorMiddleware` does not change.

### 6. The LangChain tool is made from the Mastra tool

`src/langchain/tools/get-accounts.ts` creates the Mastra tool from `AccountService` and passes it to `toLangChainTool`.
It does not use the Mastra instance, so the LangChain agents do not depend on `resolveMastra`.

`toLangChainTool` is not specific to `get_accounts`:

| Mastra                             | LangChain                                              |
| ---------------------------------- | ------------------------------------------------------ |
| `id`, `description`, `inputSchema` | `name`, `description`, `schema`                        |
| `requestContext`                   | new for each call, made from the agent context         |
| returned output                    | returned without changes                               |
| returned validation error          | thrown, so that the model does not get it as a success |
| thrown error                       | thrown without changes                                 |

`withModelOutput` stays in the agents for the other LangChain tools, and it does not change an output that is already plain.

Alternatives:

- **Call the wrapper in the agents**: rejected, because the LangChain agents would then depend on Mastra
- **Keep two versions of the logic until the migration is complete**: rejected, because each change must then be made twice

### 7. The existing tests prove that LangChain works as before

- **Agent tests**: do not change; they check the text that the model gets for a success, a bad input error, and an internal error
- **LangChain tool test**: stays; the expected outputs change from a `Result` to the plain object
- **`withModelOutput` test**: does not change
- **Agent evals**: run before the merge to check that a real model still calls the tool correctly

Two cases are missing in the LangChain tool test: service failure and invalid scope.
They are added before the tool changes, so they also describe the current behavior.
The expected output of the service failure case then changes in the same way as the others.

New tests:

- **Mastra tool**: user ID and scope passed to the service, output fields, service failure, and a missing or invalid user ID
- **Wrapper**: name, description, input schema, request context, validation error, and thrown error

`src/dependencies/mastra.ts` and `src/mastra/index.ts` have no tests, because they contain only wiring.

### 8. `npm run mastra:dev` starts Mastra Studio

- `premastra:dev` starts the local database, as `predev` does for the dev server
- `dotenvx` loads `.env`, so Mastra Studio uses the same database as the dev server
- The port comes from `MASTRA_PORT`, with `4105` as the default
- `MASTRA_HOST=localhost` makes Mastra Studio accept connections only from the local machine; without it, Mastra Studio also accepts connections from the network
- `MASTRA_TELEMETRY_DISABLED=1` turns off telemetry
- The script sets `MASTRA_HOST` and `MASTRA_TELEMETRY_DISABLED`, because they are the same on each machine, and a `.env` file that already exists does not have them
- `.env` sets `MASTRA_PORT`, because each worktree has its own port
- `.gitignore` and the ignored folders in `eslint.config.mjs` get `.mastra`, the build folder of the Mastra CLI; ESLint does not read `.gitignore`

`scripts/worktree-add.sh` handles port `41n5` in the same way as the other ports of a slot and writes it to `backend/.env` as `MASTRA_PORT`.

Alternatives:

- **Set `MASTRA_HOST` and `MASTRA_TELEMETRY_DISABLED` in `.env`**: rejected, because Git ignores `.env`, so a developer without the new lines opens Mastra Studio to the network and sends telemetry without a warning

### 9. The constitution describes the new parts

- **AI Agents technology**: add Mastra
- **Local Services**: add Mastra Studio
- **Inbound Adapters**: add Mastra Agent Tools (`src/mastra/tools`)
- **Agent DTOs**: add the output format of agent tools
- **Entry Points**: add `src/mastra`

## Risks / Trade-offs

- [The LangChain agents behave differently with the new tool] → The agent tests pass without changes, and the agent evals run before the merge
- [Mastra Studio has no sign-in and can read the data of each user in its database] → It accepts connections only from the local machine and uses the database from the local `.env`
- [A Mastra agent sends the message of a thrown error to the model, including internal details] → This change adds no Mastra agent; the change that adds the first one must hide these messages, for example with the `afterToolCall` hook
- [Mastra releases often and can change its API] → Only three source files import Mastra, and the lock file fixes the version
- [The web and background job bundles become about 0.4 MB larger] → Accepted; the agents import only the tool, not the Mastra instance
- [The install becomes larger: about 370 more packages in the lock file and 385 MB more in `node_modules`] → Accepted; about 270 of the packages come from the `mastra` CLI, which is a development dependency, and [Mastra works to reduce the number](https://github.com/mastra-ai/mastra/issues/21618)
- [Cold starts become slower] → Accepted for this change; the web bundle loads in about 670 ms instead of 620 ms on a local machine, which is near the measurement noise
- [The first Mastra agent makes cold starts much slower: with an agent and the Mastra instance, the web bundle grows from 10.7 MB to 25.7 MB and loads about 350 ms slower on a local machine] → This change adds no Mastra agent; the change that adds the first one must measure the cold start on a deployed Lambda function before the merge
- [A Lambda bundle with a Mastra agent does not load, because Mastra and `src/lambdas/esm-banner.ts` both declare `createRequire`] → This change is not affected; the change that adds the first Mastra agent must rename the import in the banner
- [A worktree that already exists has no `MASTRA_PORT` and uses the port of the main checkout] → The developer adds `MASTRA_PORT=41n5` to its `backend/.env` once

## Migration Plan

- Deploy the backend in the usual way; the change needs no data migration and no new production configuration
- To roll back, revert the change and deploy again

## Constitution Compliance

- **Backend technologies**: the change adds Mastra to the constitution
- **Vendor Independence**: complies; Mastra is a library in the backend and needs no Mastra cloud service
- **Backend Hexagonal Architecture**: complies; the Mastra tool is an inbound adapter that calls only a service, the composition root connects them, and Sheriff checks the new folders
- **Result Pattern**: complies; the service still returns a `Result`, and the tool converts it at the boundary
- **Authentication & Authorization**: complies; in production, the user ID comes only from the authenticated user, and the model cannot set it
- **Test Strategy**: complies; each new test file is next to its source file
- **Code Quality Validation**: complies; the full validation pipeline runs before completion
- No violations
