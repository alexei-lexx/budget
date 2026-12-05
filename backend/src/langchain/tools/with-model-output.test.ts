import { BaseCallbackHandler } from "@langchain/core/callbacks/base";
import { Result } from "effect";
import { ToolMessage, tool } from "langchain";
import { describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { withModelOutput } from "./with-model-output";

const schema = z.object({ id: z.string() });

const createTool = (output: unknown) =>
  tool(() => output, {
    name: "test_tool",
    description: "Test tool",
    schema,
  });

const toolCall = {
  id: "tool-call-1",
  name: "test_tool",
  args: { id: "1" },
  type: "tool_call" as const,
};

const invokeContent = async (output: unknown) => {
  const message = await withModelOutput(createTool(output)).invoke(toolCall);

  if (!(message instanceof ToolMessage)) {
    throw new Error("Expected ToolMessage");
  }

  return message.content;
};

describe("withModelOutput", () => {
  // Happy path

  it("keeps name, description, and schema", () => {
    // Arrange
    const original = createTool(Result.void);

    // Act
    const wrapped = withModelOutput(original);

    // Assert
    expect(wrapped.name).toBe("test_tool");
    expect(wrapped.description).toBe("Test tool");
    expect(wrapped.schema).toBe(original.schema);
  });

  it("converts success to model output", async () => {
    // Act
    const content = await invokeContent(Result.succeed({ id: "1" }));

    // Assert
    expect(content).toBe('{"data":{"id":"1"},"success":true}');
  });

  it("converts success without value to model output", async () => {
    // Act
    const content = await invokeContent(Result.void);

    // Assert
    expect(content).toBe('{"success":true}');
  });

  it("converts failure to model output", async () => {
    // Act
    const content = await invokeContent(Result.fail("Not found"));

    // Assert
    expect(content).toBe('{"error":"Not found","success":false}');
  });

  it("keeps output that is not Result", async () => {
    // Act
    const content = await invokeContent("plain text");

    // Assert
    expect(content).toBe("plain text");
  });

  it("passes input and config to tool", async () => {
    // Arrange
    const original = tool(
      (input, config) =>
        Result.succeed({ id: input.id, userId: config?.context?.userId }),
      { name: "test_tool", description: "Test tool", schema },
    );

    // Act
    const message = await withModelOutput(original).invoke(toolCall, {
      context: { userId: "user-1" },
    });

    // Assert
    expect(message).toBeInstanceOf(ToolMessage);
    expect(message.content).toBe(
      '{"data":{"id":"1","userId":"user-1"},"success":true}',
    );
  });

  it("gives model output to tool end callback once", async () => {
    // Arrange
    // Records tool end callback calls
    const handleToolEnd = vi.fn();
    const callbacks = [BaseCallbackHandler.fromMethods({ handleToolEnd })];

    // Act
    await withModelOutput(createTool(Result.fail("Not found"))).invoke(
      toolCall,
      { callbacks },
    );

    // Assert
    expect(handleToolEnd).toHaveBeenCalledTimes(1);
    expect(handleToolEnd.mock.calls[0]?.[0]).toBeInstanceOf(ToolMessage);
    expect(handleToolEnd.mock.calls[0]?.[0].content).toBe(
      '{"error":"Not found","success":false}',
    );
  });
});
