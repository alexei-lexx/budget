# Proposal

## Why

The project moves its AI agents from LangChain to Mastra in small steps.
Mastra has better support, is TypeScript-first, and includes a local UI (Mastra Studio), datasets, and evals.
It also lets agents and MCP servers share the same tools.

This change is the first step.
It adds a basic Mastra setup and uses one tool, `get_accounts`, as a probe.
The probe shows that a Mastra tool works in Mastra Studio, in the current LangChain agents, and in the production bundles before more code moves.

## What Changes

- Add Mastra to the backend
- Write the `get_accounts` agent tool as a Mastra tool
- Add a wrapper that makes a Mastra tool usable in a LangChain agent
- Make the LangChain `get_accounts` tool from the Mastra tool, so the assistant agent and the create-transaction agent use it without changes
- Add an npm script that starts Mastra Studio with the tool and the local database
- Give Mastra Studio its own port: `4105` in the main checkout and `41n5` in the worktree of slot `n`
- Turn off Mastra telemetry in the npm script
- Add Mastra to the constitution and to the Sheriff config
- Describe in the backend README how to start Mastra Studio and how to set the user ID

The agents receive the same tool name, description, input schema, and output as before.

Out of scope:

- Other agent tools, and the `get_accounts` tool of the MCP server
- Agents, models, prompts, and evals in Mastra
- Datasets, storage, and tracing in Mastra
- Removal of LangChain
- A default user or user presets in Mastra Studio

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
The behavior of the agents does not change, and Mastra Studio is a developer tool, so the change sets `skip_specs: true`.

## Impact

- **Dependencies**: new `@mastra/core`; new development dependency `mastra`
- **Backend agent tools**: new Mastra tool and wrapper; the LangChain `get_accounts` tool keeps its file and uses them
- **Backend agents**: no code change
- **Agent DTOs**: `src/agent-dtos/` gets a schema for the account DTO and the shared output format of agent tools
- **Backend wiring**: `src/dependencies/`
- **Lambda bundles**: the web bundle and the background job bundle include the tool code of Mastra, about 0.4 MB more each (0.1 MB compressed)
- **Configuration**: `backend/package.json`, `backend/sheriff.config.ts`, `backend/eslint.config.mjs`, `backend/.env.example`, `backend/.gitignore`
- **Worktrees**: `scripts/worktree-add.sh`; a worktree that already exists needs the new port in its `backend/.env`
- **Documentation**: `docs/constitution.md`, `docs/worktrees.md`, `backend/README.md`
- **Data**: no migration
- **GraphQL API, MCP API, frontend, infrastructure**: no change

## Constitution Compliance

- **Backend technologies**: the constitution names only LangChain for AI agents. This change adds Mastra to the constitution
- **Vendor Independence**: complies. Mastra runs inside the backend, and the change needs no Mastra cloud service
- **Backend Hexagonal Architecture**: complies. The Mastra tool is an inbound adapter that calls only a service, and Mastra Studio gets its tools from the composition root
- **Authentication & Authorization**: complies. In production, the user ID still comes from the authenticated user. Mastra Studio has no sign-in, so the developer sets the user ID by hand, and Mastra Studio runs only on the local machine with the local database
- **Test Strategy**: complies. The tests of the tool and the wrapper are next to their source files
- **Code Quality Validation**: complies. The tasks run the full validation pipeline
- No violations
