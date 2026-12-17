import { faker } from "@faker-js/faker";
import { dispatchCustomEvent } from "@langchain/core/callbacks/dispatch";
import { ToolMessage } from "@langchain/core/messages";
import { ToolInputParsingException } from "@langchain/core/tools";
import { ToolCallRequest, ToolInvocationError } from "langchain";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ModelError } from "../models/model-error";
import { createMockLogger } from "../test-utils/providers/logger-mocks";
import { InvalidDateStringError } from "../types/date-string";
import { InvalidDateTimeStringError } from "../types/date-time-string";
import { InvalidIdError } from "../types/id";
import {
  TOOL_ERROR_EVENT_NAME,
  createToolUserFacingErrorMiddleware,
} from "./tool-error-middleware";

// Outside of a LangChain run there are no callbacks to receive the event
vi.mock("@langchain/core/callbacks/dispatch", () => ({
  dispatchCustomEvent: vi.fn(),
}));

const mockLogger = createMockLogger();
const { wrapToolCall } = createToolUserFacingErrorMiddleware(mockLogger);
if (!wrapToolCall) {
  throw new Error("toolErrorMiddleware must define wrapToolCall");
}

describe("createToolUserFacingErrorMiddleware", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // Happy path

  it("returns result unchanged when tool succeeds", async () => {
    // Arrange
    const toolMessage = new ToolMessage({
      content: "tool-content-1",
      tool_call_id: "tool-call-1",
    });
    const toolHandler = vi.fn().mockResolvedValue(toolMessage);
    const request = {
      toolCall: { name: "tool-name-1", id: "tool-call-1", args: {} },
    } as ToolCallRequest;

    // Act
    const result = await wrapToolCall(request, toolHandler);

    // Assert
    expect(result).toBe(toolMessage);
  });

  it("does not dispatch tool error event when tool succeeds", async () => {
    // Arrange
    const toolMessage = new ToolMessage({
      content: "tool-content-1",
      tool_call_id: "tool-call-1",
    });
    const toolHandler = vi.fn().mockResolvedValue(toolMessage);
    const request = {
      toolCall: { name: "tool-name-1", id: "tool-call-1", args: {} },
    } as ToolCallRequest;

    // Act
    await wrapToolCall(request, toolHandler);

    // Assert
    expect(dispatchCustomEvent).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("returns original message when tool throws bad input error", async () => {
    // Arrange
    // Randomly picks among bad input error types
    const error = faker.helpers.arrayElement([
      new InvalidDateStringError("Something went wrong"),
      new InvalidDateTimeStringError("Something went wrong"),
      new InvalidIdError(),
    ]);
    const handler = vi.fn().mockRejectedValue(error);
    const request = {
      toolCall: { name: "tool-name-1", id: "tool-call-1", args: {} },
    } as ToolCallRequest;

    // Act
    const result = await wrapToolCall(request, handler);

    // Assert
    expect(result).toMatchObject({
      content: expect.stringContaining(error.message),
      name: "tool-name-1",
      status: "error",
      tool_call_id: "tool-call-1",
    });
  });

  it("returns generic message when tool throws ModelError", async () => {
    // Arrange
    const error = new ModelError("Something went wrong");
    const handler = vi.fn().mockRejectedValue(error);
    const request = {
      toolCall: { name: "tool-name-1", id: "tool-call-1", args: {} },
    } as ToolCallRequest;

    // Act
    const result = await wrapToolCall(request, handler);

    // Assert
    expect(result).toMatchObject({
      content: "Tool 'tool-name-1' failed unexpectedly.",
      name: "tool-name-1",
      status: "error",
      tool_call_id: "tool-call-1",
    });
    expect(mockLogger.error).toHaveBeenCalledWith(
      "Error in tool-name-1 tool:",
      error,
    );
  });

  it("returns generic message when tool throws other error", async () => {
    // Arrange
    const error = new Error("Something went wrong");
    const handler = vi.fn().mockRejectedValue(error);
    const request = {
      toolCall: { name: "tool-name-1", id: "tool-call-1", args: {} },
    } as ToolCallRequest;

    // Act
    const result = await wrapToolCall(request, handler);

    // Assert
    expect(result).toMatchObject({
      content: "Tool 'tool-name-1' failed unexpectedly.",
      name: "tool-name-1",
      status: "error",
      tool_call_id: "tool-call-1",
    });
    expect(mockLogger.error).toHaveBeenCalledWith(
      "Error in tool-name-1 tool:",
      error,
    );
  });

  it("dispatches tool error event with original message when tool throws bad input error", async () => {
    // Arrange
    const error = new InvalidDateStringError("Something went wrong");
    const handler = vi.fn().mockRejectedValue(error);
    const request = {
      toolCall: { name: "tool-name-1", id: "tool-call-1", args: {} },
    } as ToolCallRequest;

    // Act
    await wrapToolCall(request, handler);

    // Assert
    expect(dispatchCustomEvent).toHaveBeenCalledWith(TOOL_ERROR_EVENT_NAME, {
      toolName: "tool-name-1",
      message: error.message,
    });
  });

  it("dispatches tool error event with generic message when tool throws other error", async () => {
    // Arrange
    const error = new Error("Something went wrong");
    const handler = vi.fn().mockRejectedValue(error);
    const request = {
      toolCall: { name: "tool-name-1", id: "tool-call-1", args: {} },
    } as ToolCallRequest;

    // Act
    await wrapToolCall(request, handler);

    // Assert
    expect(dispatchCustomEvent).toHaveBeenCalledWith(TOOL_ERROR_EVENT_NAME, {
      toolName: "tool-name-1",
      message: "Tool 'tool-name-1' failed unexpectedly.",
    });
  });

  it("returns validation message when tool input is invalid", async () => {
    // Arrange
    const request = {
      toolCall: { name: "tool-name-1", id: "tool-call-1", args: {} },
    } as ToolCallRequest;
    // Simulates tool node rejecting tool arguments that do not match schema
    const error = new ToolInvocationError(
      new ToolInputParsingException("Tool input did not match expected schema"),
      request.toolCall,
    );
    const handler = vi.fn().mockRejectedValue(error);

    // Act
    const result = await wrapToolCall(request, handler);

    // Assert
    expect(result).toMatchObject({
      content: "Tool input did not match expected schema",
      name: "tool-name-1",
      status: "error",
      tool_call_id: "tool-call-1",
    });
    expect(mockLogger.error).not.toHaveBeenCalled();
  });

  it("dispatches tool error event with validation message when tool input is invalid", async () => {
    // Arrange
    const request = {
      toolCall: { name: "tool-name-1", id: "tool-call-1", args: {} },
    } as ToolCallRequest;
    // Simulates tool node rejecting tool arguments that do not match schema
    const error = new ToolInvocationError(
      new ToolInputParsingException("Tool input did not match expected schema"),
      request.toolCall,
    );
    const handler = vi.fn().mockRejectedValue(error);

    // Act
    await wrapToolCall(request, handler);

    // Assert
    expect(dispatchCustomEvent).toHaveBeenCalledWith(TOOL_ERROR_EVENT_NAME, {
      toolName: "tool-name-1",
      message: "Tool input did not match expected schema",
    });
  });
});
