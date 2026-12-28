import { Agent } from "@mastra/core/agent";
import { RequestContext } from "@mastra/core/request-context";
import { createTool } from "@mastra/core/tools";
import { MockLanguageModelV4 } from "ai/test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { toolOutputSchema } from "../../agent-dtos/tool-output";
import {
  fakeTextResponse,
  fakeToolCallsResponse,
} from "../../test-utils/language-model-fakes";
import { limitToolCalls } from "./limit-tool-calls";

describe("limitToolCalls", () => {
  const input = { amount: 1 };
  const success = { data: "Some data", success: true };
  const failure = { error: "Something went wrong", success: false };

  const execute = vi.fn();

  const createTestTool = (id: string) =>
    createTool({
      id,
      description: "Some description",
      inputSchema: z.object({ amount: z.number().positive() }),
      outputSchema: toolOutputSchema(z.string()),
      execute,
    });

  const blockedOutput = (toolName: string) => ({
    error: `Tool call limit exceeded. Do not call '${toolName}' again.`,
    success: false,
  });

  beforeEach(() => {
    vi.resetAllMocks();
  });

  // Happy path

  it("passes input and context to tool and returns its output", async () => {
    // Arrange
    const requestContext = new RequestContext<unknown>([
      ["userId", "some-user"],
    ]);
    const tool = limitToolCalls(createTestTool("some_tool"), 1);
    // Tool succeeds.
    execute.mockResolvedValue(success);

    // Act
    const output = await tool.execute(input, { requestContext });

    // Assert
    expect(output).toEqual(success);

    expect(execute).toHaveBeenCalledExactlyOnceWith(
      input,
      expect.objectContaining({ requestContext }),
    );
  });

  it("allows as many calls as limit", async () => {
    // Arrange
    const tool = limitToolCalls(createTestTool("some_tool"), 2);
    // Tool succeeds.
    execute.mockResolvedValue(success);

    // Act
    const outputs = [
      await tool.execute(input),
      await tool.execute(input),
      await tool.execute(input),
    ];

    // Assert
    expect(outputs).toEqual([success, success, blockedOutput("some_tool")]);
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it("counts calls of each tool separately", async () => {
    // Arrange
    const firstTool = limitToolCalls(createTestTool("first_tool"), 1);
    const secondTool = limitToolCalls(createTestTool("second_tool"), 2);
    // Tools succeed.
    execute.mockResolvedValue(success);

    // Act
    const firstToolOutputs = [
      await firstTool.execute(input),
      await firstTool.execute(input),
    ];
    const secondToolOutputs = [
      await secondTool.execute(input),
      await secondTool.execute(input),
      await secondTool.execute(input),
    ];

    // Assert
    expect(firstToolOutputs).toEqual([success, blockedOutput("first_tool")]);
    expect(secondToolOutputs).toEqual([
      success,
      success,
      blockedOutput("second_tool"),
    ]);
  });

  it("allows another call after tool returns failure", async () => {
    // Arrange
    const tool = limitToolCalls(createTestTool("some_tool"), 1);
    // Tool returns failure, then succeeds.
    execute.mockResolvedValueOnce(failure).mockResolvedValueOnce(success);

    // Act
    const outputs = [await tool.execute(input), await tool.execute(input)];

    // Assert
    expect(outputs).toEqual([failure, success]);
    expect(execute).toHaveBeenCalledTimes(2);
  });

  it("allows another call after agent rejects invalid input", async () => {
    // Arrange
    // Model sends invalid input, then valid input, then final text.
    const model = new MockLanguageModelV4({
      doGenerate: [
        fakeToolCallsResponse([
          { toolName: "some_tool", input: { amount: -1 } },
        ]),
        fakeToolCallsResponse([
          { toolName: "some_tool", input: { amount: 1 } },
        ]),
        fakeTextResponse(),
      ],
    });
    const agent = new Agent({
      id: "some-agent",
      name: "some-agent",
      instructions: "Some instructions",
      model,
      tools: { some_tool: limitToolCalls(createTestTool("some_tool"), 1) },
    });
    // Tool succeeds.
    execute.mockResolvedValue(success);

    // Act
    const { toolResults } = await agent.generate("Some message");

    // Assert
    expect(toolResults.map(({ payload }) => payload.result)).toEqual([
      expect.objectContaining({
        error: true,
        message: expect.stringContaining(
          "Tool input validation failed for some_tool",
        ),
      }),
      success,
    ]);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  // Validation failures

  it("fails when tool already succeeded", async () => {
    // Arrange
    const tool = limitToolCalls(createTestTool("some_tool"), 1);
    // Tool succeeds.
    execute.mockResolvedValue(success);
    await tool.execute(input);

    // Act
    const output = await tool.execute(input);

    // Assert
    expect(output).toEqual(blockedOutput("some_tool"));
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("fails when tool already returned output that does not match schema", async () => {
    // Arrange
    const tool = limitToolCalls(createTestTool("some_tool"), 1);
    // Tool returns output without required fields.
    execute.mockResolvedValue({ unexpected: true });
    await tool.execute(input);

    // Act
    const output = await tool.execute(input);

    // Assert
    expect(output).toEqual(blockedOutput("some_tool"));
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("fails for second of two parallel calls", async () => {
    // Arrange
    const tool = limitToolCalls(createTestTool("some_tool"), 1);
    // Tool succeeds.
    execute.mockResolvedValue(success);

    // Act
    const outputs = await Promise.all([
      tool.execute(input),
      tool.execute(input),
    ]);

    // Assert
    expect(outputs).toEqual([success, blockedOutput("some_tool")]);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  it("fails when tool without success field reaches limit", async () => {
    // Arrange
    // Tool returns plain text.
    execute.mockResolvedValue("Some text");
    const tool = limitToolCalls(
      createTool({
        id: "text_tool",
        description: "Some description",
        outputSchema: z.string(),
        execute,
      }),
      1,
    );

    // Act
    const outputs = [await tool.execute({}), await tool.execute({})];

    // Assert
    expect(outputs).toEqual(["Some text", blockedOutput("text_tool")]);
    expect(execute).toHaveBeenCalledTimes(1);
  });

  // Dependency failures

  it("propagates error from tool and blocks next call", async () => {
    // Arrange
    const error = new Error("Something went wrong");
    const tool = limitToolCalls(createTestTool("some_tool"), 1);
    // Tool throws.
    execute.mockRejectedValue(error);

    // Act & Assert
    await expect(tool.execute(input)).rejects.toThrow(error);
    await expect(tool.execute(input)).resolves.toEqual(
      blockedOutput("some_tool"),
    );
    expect(execute).toHaveBeenCalledTimes(1);
  });
});
