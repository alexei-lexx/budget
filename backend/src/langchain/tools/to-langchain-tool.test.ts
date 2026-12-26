import { createTool } from "@mastra/core/tools";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { toLangChainTool } from "./to-langchain-tool";

describe("toLangChainTool", () => {
  const execute = vi.fn();

  const mastraTool = createTool({
    id: "test_tool",
    description: "Test tool",
    inputSchema: z.object({ id: z.string() }),
    requestContextSchema: z.object({ userId: z.string() }),
    execute: async (input, { requestContext }) =>
      execute(input, requestContext.get("userId")),
  });

  const langChainTool = toLangChainTool(mastraTool);
  const input = { id: "id-1" };
  const context = { userId: "user-1" };

  beforeEach(() => {
    execute.mockReset();
  });

  // Happy path

  it("takes name, description, and input schema from Mastra tool", () => {
    // Assert
    expect(langChainTool).toMatchObject({
      name: "test_tool",
      description: "Test tool",
    });
    expect(langChainTool.schema).toBe(mastraTool.inputSchema);
  });

  it("passes input and agent context to Mastra tool", async () => {
    // Act
    await langChainTool.invoke(input, { context });

    // Assert
    expect(execute).toHaveBeenCalledExactlyOnceWith(input, "user-1");
  });

  it("returns output without changes", async () => {
    // Arrange
    const output = { data: [{ name: "John Doe" }], success: true };
    // Returns tool output
    execute.mockResolvedValue(output);

    // Act
    const result = await langChainTool.invoke(input, { context });

    // Assert
    expect(result).toBe(output);
  });

  // Validation failures

  it("fails when Mastra tool has no execute function", () => {
    // Arrange
    const mastraToolWithoutExecute = createTool({
      id: "test_tool",
      description: "Test tool",
      inputSchema: z.object({}),
    });

    // Act & Assert
    expect(() => toLangChainTool(mastraToolWithoutExecute)).toThrow(
      "Mastra tool 'test_tool' has no execute function",
    );
  });

  it("fails when input schema is not Zod object", () => {
    // Arrange
    const mastraToolWithStringInput = createTool({
      id: "test_tool",
      description: "Test tool",
      inputSchema: z.string(),
      execute,
    });

    // Act & Assert
    expect(() => toLangChainTool(mastraToolWithStringInput)).toThrow(
      "Input schema of Mastra tool 'test_tool' is not a Zod object",
    );
  });

  it("fails when agent context is invalid", async () => {
    // Act & Assert
    await expect(langChainTool.invoke(input, { context: {} })).rejects.toThrow(
      "Request context validation failed for test_tool",
    );
    expect(execute).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("propagates error from Mastra tool", async () => {
    // Arrange
    const error = new Error("Something went wrong");
    // Throws error
    execute.mockRejectedValue(error);

    // Act & Assert
    await expect(langChainTool.invoke(input, { context })).rejects.toBe(error);
  });
});
