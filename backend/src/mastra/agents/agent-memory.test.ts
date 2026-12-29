import type { DynamoDBDocumentClient } from "@aws-sdk/lib-dynamodb";
import { describe, expect, it, vi } from "vitest";
import { createAgentMemory } from "./agent-memory";

describe("createAgentMemory", () => {
  // Mastra adapter rejects client without send method.
  const documentClient = {
    send: vi.fn(),
  } as unknown as DynamoDBDocumentClient;
  const tableName = "some-table";
  const maxMessages = 20;
  const messageTtlSeconds = 60;

  // Happy path

  it("accepts thread expiry that is higher than message expiry", () => {
    // Act & Assert
    expect(() =>
      createAgentMemory({
        documentClient,
        tableName,
        maxMessages,
        messageTtlSeconds,
        threadTtlSeconds: messageTtlSeconds + 1,
      }),
    ).not.toThrow();
  });

  // Validation failures

  it("fails when message expiry is zero", () => {
    // Act & Assert
    expect(() =>
      createAgentMemory({
        documentClient,
        tableName,
        maxMessages,
        messageTtlSeconds: 0,
        threadTtlSeconds: 1,
      }),
    ).toThrow("Message expiry must be higher than zero");
  });

  it("fails when message expiry is negative", () => {
    // Act & Assert
    expect(() =>
      createAgentMemory({
        documentClient,
        tableName,
        maxMessages,
        messageTtlSeconds: -1,
        threadTtlSeconds: 1,
      }),
    ).toThrow("Message expiry must be higher than zero");
  });

  it("fails when thread expiry is equal to message expiry", () => {
    // Act & Assert
    expect(() =>
      createAgentMemory({
        documentClient,
        tableName,
        maxMessages,
        messageTtlSeconds,
        threadTtlSeconds: messageTtlSeconds,
      }),
    ).toThrow("Thread expiry must be higher than message expiry");
  });

  it("fails when thread expiry is lower than message expiry", () => {
    // Act & Assert
    expect(() =>
      createAgentMemory({
        documentClient,
        tableName,
        maxMessages,
        messageTtlSeconds,
        threadTtlSeconds: messageTtlSeconds - 1,
      }),
    ).toThrow("Thread expiry must be higher than message expiry");
  });
});
