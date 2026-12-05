import { CallbackManager } from "@langchain/core/callbacks/manager";
import type { Serialized } from "@langchain/core/load/serializable";
import { Result } from "effect";
import {
  AIMessage,
  BaseMessage,
  ReactAgent,
  ToolMessage,
  createAgent,
  fakeModel,
  tool,
} from "langchain";
import { type Mock, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { createMockLogger } from "../utils/test-utils/providers/logger-mocks";
import { LangChainAgent } from "./langchain-agent";
import {
  TOOL_ERROR_EVENT_NAME,
  createToolUserFacingErrorMiddleware,
} from "./tool-error-middleware";

type AgentInvokeFn = (
  input: unknown,
  options?: unknown,
) => Promise<{ messages: BaseMessage[] }>;

describe("LangChainAgent", () => {
  const state = { messages: [{ role: "user" as const, content: "Hello" }] };
  const config = { context: { userId: "user-123" } };

  let mockAgent: { invoke: Mock<AgentInvokeFn> };
  let agent: LangChainAgent<Record<string, unknown>>;

  describe("invoke", () => {
    beforeEach(() => {
      mockAgent = { invoke: vi.fn<AgentInvokeFn>() };
      agent = new LangChainAgent(mockAgent as unknown as ReactAgent);
      vi.clearAllMocks();
    });

    // Happy path

    it("returns answer from last message", async () => {
      // Arrange
      mockAgent.invoke.mockResolvedValue({
        messages: [
          new AIMessage({ content: "First message" }),
          new AIMessage({ content: "Last message" }),
        ],
      });

      // Act & Assert
      const result = await agent.invoke(state, config);
      expect(result.answer).toBe("Last message");
    });

    it("trims whitespace from answer", async () => {
      // Arrange
      mockAgent.invoke.mockResolvedValue({
        messages: [new AIMessage({ content: "  Answer  " })],
      });

      // Act & Assert
      const result = await agent.invoke(state, config);
      expect(result.answer).toBe("Answer");
    });

    it("passes messages mapped to role and content to underlying agent", async () => {
      // Arrange
      mockAgent.invoke.mockResolvedValue({
        messages: [new AIMessage({ content: "Answer" })],
      });

      // Act
      await agent.invoke(state, config);

      // Assert
      const [passedState] = mockAgent.invoke.mock.calls[0] as [
        { messages: { role: string; content: string }[] },
        unknown,
      ];
      expect(passedState.messages).toEqual([
        { role: "user", content: "Hello" },
      ]);
    });

    it("passes context to underlying agent", async () => {
      // Arrange
      mockAgent.invoke.mockResolvedValue({
        messages: [new AIMessage({ content: "Answer" })],
      });

      // Act
      await agent.invoke(state, config);

      // Assert
      const [, passedConfig] = mockAgent.invoke.mock.calls[0] as [
        unknown,
        { context: { userId: string } },
      ];
      expect(passedConfig.context.userId).toBe("user-123");
    });

    it("builds agentTrace TEXT entry from text block", async () => {
      // Arrange
      mockAgent.invoke.mockImplementation(async (_state, options) => {
        const { callbacks } = options as { callbacks: CallbackManager };
        const llmResult = {
          generations: [
            [{ text: "", message: new AIMessage({ content: "Thinking..." }) }],
          ],
        };

        for (const handler of callbacks.handlers) {
          await handler.handleLLMEnd?.(llmResult, "run-id");
        }

        return { messages: [new AIMessage({ content: "Answer" })] };
      });

      // Act
      const result = await agent.invoke(state, config);

      // Assert
      expect(result.agentTrace).toEqual([
        { type: "TEXT", content: "Thinking..." },
      ]);
    });

    it("builds agentTrace TEXT entry from reasoning block", async () => {
      // Arrange
      mockAgent.invoke.mockImplementation(async (_state, options) => {
        const { callbacks } = options as { callbacks: CallbackManager };
        const llmResult = {
          generations: [
            [
              {
                text: "",
                message: new AIMessage({
                  content: [{ type: "reasoning", reasoning: "Thinking..." }],
                }),
              },
            ],
          ],
        };

        for (const handler of callbacks.handlers) {
          await handler.handleLLMEnd?.(llmResult, "run-id");
        }

        return { messages: [new AIMessage({ content: "Answer" })] };
      });

      // Act
      const result = await agent.invoke(state, config);

      // Assert
      expect(result.agentTrace).toEqual([
        { type: "TEXT", content: "Thinking..." },
      ]);
    });

    it("builds agentTrace TOOL_RESULT entry from tool callback", async () => {
      // Arrange
      mockAgent.invoke.mockImplementation(async (_state, options) => {
        const { callbacks } = options as { callbacks: CallbackManager };
        const toolMessage = new ToolMessage({
          content: "42",
          tool_call_id: "call-1",
          name: "sum",
        });

        for (const handler of callbacks.handlers) {
          await handler.handleToolEnd?.(toolMessage, "run-id");
        }

        return { messages: [new AIMessage({ content: "Answer" })] };
      });

      // Act
      const result = await agent.invoke(state, config);

      // Assert
      expect(result.agentTrace).toEqual([
        {
          type: "TOOL_RESULT",
          toolName: "sum",
          output: "42",
        },
      ]);
    });

    it("builds agentTrace TOOL_ERROR entry from tool error event", async () => {
      // Arrange
      mockAgent.invoke.mockImplementation(async (_state, options) => {
        const { callbacks } = options as { callbacks: CallbackManager };

        for (const handler of callbacks.handlers) {
          await handler.handleCustomEvent?.(
            TOOL_ERROR_EVENT_NAME,
            { toolName: "sum", message: "Tool 'sum' failed unexpectedly." },
            "run-id",
          );
        }

        return { messages: [new AIMessage({ content: "Answer" })] };
      });

      // Act
      const result = await agent.invoke(state, config);

      // Assert
      expect(result.agentTrace).toEqual([
        {
          type: "TOOL_ERROR",
          toolName: "sum",
          message: "Tool 'sum' failed unexpectedly.",
        },
      ]);
    });

    it("ignores other custom events", async () => {
      // Arrange
      mockAgent.invoke.mockImplementation(async (_state, options) => {
        const { callbacks } = options as { callbacks: CallbackManager };

        for (const handler of callbacks.handlers) {
          await handler.handleCustomEvent?.(
            "other_event",
            { toolName: "sum", message: "Other message" },
            "run-id",
          );
        }

        return { messages: [new AIMessage({ content: "Answer" })] };
      });

      // Act
      const result = await agent.invoke(state, config);

      // Assert
      expect(result.agentTrace).toEqual([]);
    });

    it("builds toolExecutions entry from tool callbacks", async () => {
      // Arrange
      mockAgent.invoke.mockImplementation(async (_state, options) => {
        const { callbacks } = options as { callbacks: CallbackManager };
        const toolMessage = new ToolMessage({
          content: "42",
          tool_call_id: "call-1",
          name: "sum",
        });

        for (const handler of callbacks.handlers) {
          await handler.handleToolStart?.(
            { lc: 1, type: "not_implemented", id: [] } satisfies Serialized,
            '{"a":1}',
            "run-1",
          );
          await handler.handleToolEnd?.(toolMessage, "run-1");
        }

        return { messages: [new AIMessage({ content: "Answer" })] };
      });

      // Act
      const result = await agent.invoke(state, config);

      // Assert
      expect(result.toolExecutions).toEqual([
        { tool: "sum", input: '{"a":1}', output: "42" },
      ]);
    });

    it("uses 'Unknown arguments' in toolExecutions when handleToolStart was not fired", async () => {
      // Arrange
      mockAgent.invoke.mockImplementation(async (_state, options) => {
        const { callbacks } = options as { callbacks: CallbackManager };

        // handleToolEnd fires without a prior handleToolStart for the same runId
        const toolMessage = new ToolMessage({
          content: "42",
          tool_call_id: "call-1",
          name: "sum",
        });

        for (const handler of callbacks.handlers) {
          await handler.handleToolEnd?.(toolMessage, "run-orphan");
        }

        return { messages: [new AIMessage({ content: "Answer" })] };
      });

      // Act
      const result = await agent.invoke(state, config);

      // Assert
      expect(result.toolExecutions).toEqual([
        { tool: "sum", input: "Unknown arguments", output: "42" },
      ]);
    });

    it("builds separate toolExecutions entries for multiple tool calls", async () => {
      // Arrange
      mockAgent.invoke.mockImplementation(async (_state, options) => {
        const { callbacks } = options as { callbacks: CallbackManager };

        const firstToolMessage = new ToolMessage({
          content: "3",
          tool_call_id: "call-1",
          name: "add",
        });
        const secondToolMessage = new ToolMessage({
          content: "6",
          tool_call_id: "call-2",
          name: "multiply",
        });

        for (const handler of callbacks.handlers) {
          await handler.handleToolStart?.(
            { lc: 1, type: "not_implemented", id: [] } satisfies Serialized,
            '{"a":1,"b":2}',
            "run-1",
          );
          await handler.handleToolEnd?.(firstToolMessage, "run-1");
          await handler.handleToolStart?.(
            { lc: 1, type: "not_implemented", id: [] } satisfies Serialized,
            '{"a":2,"b":3}',
            "run-2",
          );
          await handler.handleToolEnd?.(secondToolMessage, "run-2");
        }

        return { messages: [new AIMessage({ content: "Answer" })] };
      });

      // Act
      const result = await agent.invoke(state, config);

      // Assert
      expect(result.toolExecutions).toEqual([
        { tool: "add", input: '{"a":1,"b":2}', output: "3" },
        { tool: "multiply", input: '{"a":2,"b":3}', output: "6" },
      ]);
    });

    // Dependency failures

    it("propagates error from underlying agent", async () => {
      // Arrange
      mockAgent.invoke.mockRejectedValue(new Error("Agent error"));

      // Act & Assert
      await expect(agent.invoke(state, config)).rejects.toThrow("Agent error");
    });

    describe("when tool call fails", () => {
      const createAgentWithErrorMiddleware = (
        model: ReturnType<typeof fakeModel>,
        tools: Parameters<typeof createAgent>[0]["tools"],
      ) =>
        createAgent({
          model,
          tools,
          middleware: [createToolUserFacingErrorMiddleware(createMockLogger())],
        });

      const failingTool = tool(
        () => {
          throw new Error("Unexpected error");
        },
        {
          name: "failing_tool",
          description: "Always fails",
          schema: z.object({}),
        },
      );

      it("builds agentTrace TOOL_ERROR entry with validation message for invalid tool input", async () => {
        // Arrange
        const countTool = tool(
          ({ numbers }) => Result.succeed(numbers.length),
          {
            name: "count",
            description: "Counts numbers",
            schema: z.object({ numbers: z.array(z.number()) }),
          },
        );
        // Model calls tool with string instead of number array, then answers
        const model = fakeModel()
          .respondWithTools([{ name: "count", args: { numbers: "abc" } }])
          .respond(new AIMessage("Done"));
        const realAgent = new LangChainAgent(
          createAgentWithErrorMiddleware(model, [countTool]),
        );

        // Act
        const result = await realAgent.invoke(state, config);

        // Assert
        // Fake model adds TEXT messages that do not matter here
        const toolMessages = result.agentTrace.filter(
          (message) => message.type !== "TEXT",
        );
        expect(toolMessages).toEqual([
          {
            type: "TOOL_CALL",
            toolName: "count",
            input: JSON.stringify({ numbers: "abc" }, null, 2),
          },
          {
            type: "TOOL_ERROR",
            toolName: "count",
            message: expect.stringContaining(
              "Received tool input did not match expected schema",
            ),
          },
        ]);
      });

      it("builds agentTrace TOOL_ERROR entry with generic message for unexpected error", async () => {
        // Arrange
        // Model calls failing tool, then answers
        const model = fakeModel()
          .respondWithTools([{ name: "failing_tool", args: {} }])
          .respond(new AIMessage("Done"));
        const realAgent = new LangChainAgent(
          createAgentWithErrorMiddleware(model, [failingTool]),
        );

        // Act
        const result = await realAgent.invoke(state, config);

        // Assert
        // Fake model adds TEXT messages that do not matter here
        const toolMessages = result.agentTrace.filter(
          (message) => message.type !== "TEXT",
        );
        expect(toolMessages).toEqual([
          { type: "TOOL_CALL", toolName: "failing_tool", input: "{}" },
          {
            type: "TOOL_ERROR",
            toolName: "failing_tool",
            message: "Tool 'failing_tool' failed unexpectedly.",
          },
        ]);
      });

      it("builds agentTrace TOOL_ERROR entry for failed tool call of inner agent", async () => {
        // Arrange
        // Inner model calls failing tool, then answers
        const innerModel = fakeModel()
          .respondWithTools([{ name: "failing_tool", args: {} }])
          .respond(new AIMessage("Inner done"));
        const innerAgent = createAgentWithErrorMiddleware(innerModel, [
          failingTool,
        ]);
        const innerAgentTool = tool(
          async (_input, runConfig) => {
            await innerAgent.invoke(
              { messages: [{ role: "user", content: "Inner request" }] },
              runConfig,
            );

            return "Inner agent finished";
          },
          {
            name: "inner_agent_tool",
            description: "Runs inner agent",
            schema: z.object({}),
          },
        );
        // Outer model calls inner agent tool, then answers
        const outerModel = fakeModel()
          .respondWithTools([{ name: "inner_agent_tool", args: {} }])
          .respond(new AIMessage("Done"));
        const realAgent = new LangChainAgent(
          createAgentWithErrorMiddleware(outerModel, [innerAgentTool]),
        );

        // Act
        const result = await realAgent.invoke(state, config);

        // Assert
        expect(result.agentTrace).toContainEqual({
          type: "TOOL_ERROR",
          toolName: "failing_tool",
          message: "Tool 'failing_tool' failed unexpectedly.",
        });
      });
    });
  });
});
