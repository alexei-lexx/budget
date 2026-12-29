# Design

## Context

See `proposal.md` for the motivation and the scope.

The Mastra create-transaction agent already has the model settings, the error handling, and the trace storage that the assistant agent needs.
Its design is `add-mastra-create-transaction-agent` in the OpenSpec archive.

Checks with `@mastra/core` 1.91.0, `@mastra/memory` 1.45.0, `@mastra/dynamodb` 1.5.5, DynamoDB Local, and a fake model showed:

- A new agent instance continues a chat, and the model gets the earlier tool calls and tool results
- The adapter needs only the index `gsi1` for memory
- The expiry time of a thread starts when the thread is created, and later messages do not extend it
- A chat continues when its thread record is gone, and Mastra creates the thread again
- Mastra rejects a run when the thread belongs to another user, before the first model call

## Goals / Non-Goals

**Goals:**

- Prove the memory with the code that the app will use later
- Share the error hook, the request context check, and the default options between both Mastra agents
- Keep Mastra agent code out of the Lambda bundles

**Non-Goals:**

- An implementation of the agent port
- Semantic recall, working memory, and generated thread titles
- A filter for tool results in the history

## Decisions

### 1. Structure

```text
backend/src/
  db/
    table-definitions.ts             adds the memory table
  dependencies/
    ai-defaults.ts                   gets the chat history defaults from ai.ts and the thread expiry
    ai.ts                            imports these defaults
    mastra.ts                        creates the memory and the assistant agent
  langchain/agents/
    assistant-agent.ts               uses the shared prompt
  mastra/agents/
    agent-default-options.ts         moved from the create-transaction agent
    agent-memory.ts                  new Mastra memory with DynamoDB storage
    agent-request-context.ts         moved from the create-transaction agent
    assistant-agent.ts               new Mastra agent
    assistant-prompt.ts              system prompt, moved from the LangChain agent
    create-transaction-agent.ts      uses the moved parts
    tool-error-hook.ts               moved from the create-transaction agent
infra-cdk/lib/
  backend-cdk-stack.ts               adds the memory table and the access to it
```

### 2. Both assistant agents use one prompt function

`createSystemPrompt({ today })` in `assistant-prompt.ts` returns the current prompt text with the date.
The file has no Mastra imports, because the LangChain agent is in the Lambda bundles.
The create-transaction agents already share their prompt in the same way.

Alternative:

- **Remove the rules for logging transactions until the subagent exists**: rejected, because the next step adds them again, and no user can reach this agent

### 3. The two Mastra agents share their common parts

Three parts of the create-transaction agent move to their own files without a change in behavior:

- `agentRequestContextSchema`: requires `userId`, `today`, and `isVoiceInput`
- `createToolErrorHook(logger)`: hides internal errors from the model and logs them
- `createAgentDefaultOptions(modelSettings)`: sets the limit of 20 steps, the model settings, and `store: false` for OpenAI

The assistant agent does not use `isVoiceInput` yet, but its subagent will need it.
`mastra.ts` resolves the model and its settings once for both agents.

Both agents send `LANGCHAIN_TEMPERATURE` to every model, not only to Bedrock models as before.
The OpenAI provider removes it for the reasoning models that it knows, because they reject it.
Other OpenAI models, such as `gpt-4.1`, now use it.

Alternative:

- **Copy the parts**: rejected, because they protect user data, and two copies can become different

### 4. The agent memory has its own DynamoDB store

`createAgentMemory({ documentClient, tableName, maxMessages, messageTtlSeconds, threadTtlSeconds })` returns the memory:

```ts
new Memory({
  storage: new DynamoDBStore({
    name: "agent-memory",
    config: {
      id: "agent-memory",
      client: documentClient,
      tableName,
      ttl: {
        message: { enabled: true, defaultTtlSeconds: messageTtlSeconds },
        thread: { enabled: true, defaultTtlSeconds: threadTtlSeconds },
      },
    },
  }),
  options: { lastMessages: maxMessages },
});
```

The agent gets the memory as a parameter.
The function has its own file, because `mastra.ts` and the unit test both use it.

The store uses the document client of the project, so it has the same endpoint, region, and credentials as the repositories.
The storage of the Mastra instance does not change, so the traces stay in LibSQL.

Alternatives:

- **`MemoryStorageDynamoDB` directly**: rejected, because this class ignores the `client` option and connects with the default AWS credentials, so local code could use a real AWS account
- **`MastraCompositeStore` on the Mastra instance**: rejected, because it needs more code for the same result
- **A memory adapter on top of the repositories**: rejected, because it needs much more code and does not prove the Mastra adapter

### 5. One new table with one index

| Part             | Value                                               |
| ---------------- | --------------------------------------------------- |
| Partition key    | `pk`                                                |
| Sort key         | `sk`                                                |
| Index `gsi1`     | `gsi1pk`, `gsi1sk`, all attributes                  |
| Expiry attribute | `ttl`                                               |
| Local names      | `MastraMemory` and `_test_MastraMemory`             |
| CDK              | `MastraMemoryTable`, with `commonTableOptions`      |
| Variable         | `MASTRA_MEMORY_TABLE_NAME`, in both `.env` examples |

The adapter defines the names of the keys and the index.
The index finds the messages of a thread and the threads of a user.

The web Lambda and the background job Lambda get `grantReadWriteData`, because both run the assistant today.
The variable goes into the shared configuration of the Lambdas, like the other table names.

Alternatives:

- **Use the `ChatMessages` table**: rejected, because its keys do not fit the adapter
- **Add `gsi2` from the adapter documentation**: rejected, because only traces and workflows use it

### 6. Messages expire after 24 hours and threads after 30 days

| Variable                    | Default           | Use                                 |
| --------------------------- | ----------------- | ----------------------------------- |
| `CHAT_HISTORY_MAX_MESSAGES` | 20                | Number of messages that a run loads |
| `CHAT_MESSAGE_TTL_SECONDS`  | 86400 (24 hours)  | Expiry time of a message            |
| `CHAT_THREAD_TTL_SECONDS`   | 2592000 (30 days) | Expiry time of a thread, new        |

The app already uses the first two variables with the same meaning.
The new variable is optional, like the other two, and both `.env` examples contain it as a comment.

`createAgentMemory` throws an error in two cases:

- The message expiry is not higher than zero, because the adapter then saves messages that never expire
- The thread expiry is not higher than the message expiry, because DynamoDB then deletes the thread of each chat before its messages

DynamoDB deletes each record by its own expiry time.
A Telegram chat always uses the same thread, so its thread can still expire during use, and the next message creates it again.

Alternatives:

- **Keep threads forever**: rejected, because each web chat session leaves a record that nothing deletes
- **One expiry time for messages and threads**: rejected, because an active chat then loses its thread every day
- **A constant for the thread expiry**: rejected, because the message expiry is already a variable

### 7. The thread ID separates the users

This change needs no code for this, because only Mastra Studio calls the agent, and Studio creates its own thread IDs.

In step 8 of the migration plan, the app builds the thread ID as `<user ID>:<session ID>`:

- The user ID comes only from the signed-in user
- The full thread ID stays internal, and the client sends and receives only the session ID
- A user who sends the session ID of another user gets a separate, empty thread

Mastra also requires an owner (`resource`) for each run, so the app passes the same user ID.

Alternative:

- **Session ID as the thread ID, with only the owner check of Mastra**: rejected, because the owner is lost when the thread expires, and another user who knows the thread ID can then take the thread

### 8. The constitution gets an exception

Mastra memory uses its own storage adapter, not a repository.
The exception also covers record hydration, soft-deletion, and the user ID filter in each query.

### 9. Tests

The tests check the code of this project, not the behavior of Mastra.
No automated test checks how the Mastra adapter saves and loads chats, or which expiry times it sets.

**Unit test** `agent-memory.test.ts`:

- `createAgentMemory` accepts a thread expiry that is higher than the message expiry
- `createAgentMemory` throws an error if the thread expiry is not higher than the message expiry
- `createAgentMemory` throws an error if the message expiry is zero or negative

**Unit tests** `assistant-agent.test.ts`, with a fake model and a memory mock:

- The service gets the user ID from the request context and the input from the model
- The system prompt is the result of `createSystemPrompt`
- The model gets the message of a service failure
- The model gets the message of a bad input error
- The model gets only a generic message for an internal error
- The log gets the original error

**Other tests:**

- `assistant-prompt.test.ts`: the prompt contains the current date
- `backend-cdk.test.ts`: the number of tables changes from eight to nine
- `truncate-tables.db.test.ts`: the test that clears all application tables includes the memory table
- `create-transaction-agent.test.ts`: the model settings use the timeout format of Mastra
- The other existing tests do not change

**Check in Mastra Studio**, done by the coding agent with Playwright and a real model:

1. Ask about the spending in one category
2. Restart Mastra Studio
3. Ask "and the month before?" in the same chat, and check that the answer uses the same category
4. Check that the memory table contains the thread and its messages
5. Check that the `Traces` tab shows the runs

## Risks / Trade-offs

- [The installed OpenAI provider does not know a new reasoning model, so it sends the temperature and the model rejects the run] → Accepted for Mastra Studio; an update of the provider adds new models
- [An answer with its tool results is larger than 400 KB, so the run fails and the user gets no answer] → Accepted for Mastra Studio; in a check, 1000 transactions needed 276 KB, and step 8 must handle this case
- [A thread expires during an active chat, and another user takes it before the next message] → The thread ID in step 8 starts with the user ID, so another user cannot use it; a unit test in step 8 checks the thread ID
- [The model answers from an old tool result instead of new data] → The check in Mastra Studio and the experiments in step 7 can show this; Mastra has a processor that removes tool calls from the history
- [DynamoDB updates the index with a short delay, so a very fast follow-up question can miss the last answer] → Accepted; DynamoDB Local may not show this, so step 8 must check it on AWS
- [DynamoDB deletes expired messages late, so the model can get an older message] → Accepted; the current app has the same limitation
- [The production table differs from the local table, and no test finds it] → The review compares both definitions; the production table is empty until step 8, so it can still be replaced

## Migration Plan

1. Add `MASTRA_MEMORY_TABLE_NAME` to the local `.env` and `.env.test` files
2. Run `db:create` and `test:db:create`
3. Deploy in the usual way; CDK creates the empty table

To roll back, revert the change and deploy again.
The production table stays in AWS because of its deletion protection, so delete it by hand if it is not needed.

## Constitution Compliance

- **Backend Repositories, Database Record Hydration, Soft-Deletion**: exception for Mastra memory, because its adapter reads and writes the table
- **Authentication & Authorization**: exception for the memory table, because the thread ID separates the users, as decision 7 describes; the tools still read the user ID only from the request context
- **Vendor Independence**: complies, because only `agent-memory.ts` and `mastra.ts` depend on DynamoDB, and Mastra has adapters for other databases
- **Configuration**: complies, because the table name and the history settings come from environment variables
- **Backend Hexagonal Architecture**: complies, because the agent and its memory are outbound adapters, and the composition root creates them
- **Test Strategy**: complies, because each test is next to its source file
- **Code Quality Validation**: complies, because the full validation pipeline runs in `backend` and `infra-cdk`

No other violations.
