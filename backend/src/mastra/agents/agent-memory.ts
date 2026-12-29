import type { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { DynamoDBStore } from "@mastra/dynamodb";
import { Memory } from "@mastra/memory";

export function createAgentMemory({
  documentClient,
  tableName,
  maxMessages,
  messageTtlSeconds,
  threadTtlSeconds,
}: {
  documentClient: DynamoDBDocumentClient;
  tableName: string;
  maxMessages: number;
  messageTtlSeconds: number;
  threadTtlSeconds: number;
}) {
  // Otherwise the adapter saves messages without an expiry time.
  if (messageTtlSeconds <= 0) {
    throw new Error("Message expiry must be higher than zero");
  }

  // Otherwise DynamoDB deletes the thread of each chat before its messages.
  if (threadTtlSeconds <= messageTtlSeconds) {
    throw new Error("Thread expiry must be higher than message expiry");
  }

  return new Memory({
    storage: new DynamoDBStore({
      name: "agent-memory",
      config: {
        id: "agent-memory",
        client: documentClient,
        tableName,
        // Chat history is temporary, so it expires instead of soft-deletion.
        ttl: {
          message: { enabled: true, defaultTtlSeconds: messageTtlSeconds },
          thread: { enabled: true, defaultTtlSeconds: threadTtlSeconds },
        },
      },
    }),
    options: { lastMessages: maxMessages },
  });
}
