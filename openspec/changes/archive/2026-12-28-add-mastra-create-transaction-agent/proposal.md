# Proposal

## Why

The project moves its AI agents from LangChain to Mastra in small steps.
All tools of the create-transaction agent are already Mastra tools, so the agent itself is the next risk to test.

This change adds the agent to Mastra and runs it only in Mastra Studio.
It shows that a Mastra agent works with the current models, prompt, and safety rules before users depend on it.

## What Changes

- Add the create-transaction agent as a Mastra agent
- Support the Bedrock and OpenAI models that the LangChain agent supports, with the same `LANGCHAIN_*` settings
- Use one system prompt for the LangChain agent and the Mastra agent
- Keep the safety rules of the LangChain agent:
  - At most one created transaction in each run, through a call limit that can be set for any tool
  - The model gets a generic message for an internal error, and the log and the trace keep the details
- Let the agent retry a failed creation, which the call limit of the LangChain agent blocks
- Show the agent in Mastra Studio instead of its six separate tools
- Record the traces of the agent in a local database file, so that Mastra Studio shows each model call, tool call, and error
- Show the reasoning messages of the model in Mastra Studio
- Migrate the test cases of the LangChain agent that check the code of this project, and add cases for the Mastra agent
- Check the agent by hand in Mastra Studio with one Bedrock model and one OpenAI model
- Add Mastra agents to the constitution and to the Sheriff config
- Update the Mastra Studio steps in the backend README, because the request context is now set for the agent, not for a tool

The app continues to use the LangChain agent, so users see no change.

Out of scope:

- Use of the Mastra agent in the app, including the adapter for the agent port, the trace panel, and LangSmith tracing
- Agent evals in Mastra, and the removal of Phoenix
- Memory, because this agent handles one message at a time
- The assistant agent and the tools that only it uses
- The MCP server
- Removal of LangChain

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None.
The behavior of the app does not change, and Mastra Studio is a developer tool, so the change sets `skip_specs: true`.

## Impact

- **Dependencies**: new `@ai-sdk/openai`, `@mastra/observability`, and `@mastra/libsql`; `ai` and `@ai-sdk/amazon-bedrock` are no longer only development dependencies
- **Backend agents**: new Mastra agent in `src/mastra/agents`; the LangChain agent changes only the source of its prompt
- **Backend agent tools**: no change
- **Backend wiring**: `src/dependencies/mastra.ts`; the default model settings move from `src/dependencies/ai.ts` to a shared file
- **Lambda bundles**: they do not include the Mastra agent, because no Lambda function uses the Mastra instance
- **Mastra Studio**: the agent calls a real model, which has a cost, and writes transactions to the local database
- **Trace data**: traces contain financial data; they stay in a local file that Git ignores, and the change does not send them to the Mastra platform
- **Configuration**: `backend/package.json`, `backend/sheriff.config.ts`, `backend/.gitignore`; the `.env` files need no new variables
- **Documentation**: `docs/constitution.md`, `backend/README.md`
- **Data**: no migration
- **GraphQL API, MCP API, frontend, infrastructure**: no change

## Constitution Compliance

- **Vendor Independence**: complies. The agent and its traces need no Mastra cloud service, and a setting selects the model provider
- **Backend Hexagonal Architecture**: complies. The constitution describes only LangChain agents, so this change adds Mastra agents as outbound adapters. The composition root creates the agent. The agent does not implement the agent port yet, because no service calls it
- **Authentication & Authorization**: complies. The tools read the user ID only from the request context, so the model cannot see or set it. Mastra Studio has no sign-in, so the developer sets the user ID by hand, and Mastra Studio runs only on the local machine with the local database
- **Result Pattern**: not affected. The services and tools do not change
- **Test Strategy**: complies. Each test file is next to its source file
- **Code Quality Validation**: complies. The full validation pipeline runs before completion
- No violations
