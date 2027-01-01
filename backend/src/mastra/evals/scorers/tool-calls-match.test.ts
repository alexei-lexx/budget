import { describe, expect, it } from "vitest";
import { toolCallsMatchScorer } from "./tool-calls-match";

const sendEmailCall = {
  name: "send_email",
  args: { subject: "Hello", to: "bob@example.com" },
};
const getWeatherCall = { name: "get_weather", args: { city: "Paris" } };

describe("toolCallsMatchScorer", () => {
  // Happy path

  it("returns 1 when expected call is among other calls", async () => {
    // Act
    const { score } = await toolCallsMatchScorer.run({
      output: { agentReply: "OK", toolCalls: [getWeatherCall, sendEmailCall] },
      groundTruth: { toolCalls: [sendEmailCall] },
    });

    // Assert
    expect(score).toBe(1);
  });

  it("returns 1 when expected call has extra arguments", async () => {
    // Act
    const { score } = await toolCallsMatchScorer.run({
      output: {
        agentReply: "OK",
        toolCalls: [
          {
            ...sendEmailCall,
            args: { ...sendEmailCall.args, body: "How are you?" },
          },
        ],
      },
      groundTruth: { toolCalls: [sendEmailCall] },
    });

    // Assert
    expect(score).toBe(1);
  });

  it("returns 1 when argument expected as undefined is not sent", async () => {
    // Act
    const { score } = await toolCallsMatchScorer.run({
      output: { agentReply: "OK", toolCalls: [sendEmailCall] },
      groundTruth: {
        toolCalls: [
          {
            ...sendEmailCall,
            args: { ...sendEmailCall.args, body: { $undefined: true } },
          },
        ],
      },
    });

    // Assert
    expect(score).toBe(1);
  });

  it("returns 0 when argument expected as undefined is null", async () => {
    // Act
    const { score } = await toolCallsMatchScorer.run({
      output: {
        agentReply: "OK",
        toolCalls: [
          { ...sendEmailCall, args: { ...sendEmailCall.args, body: null } },
        ],
      },
      groundTruth: {
        toolCalls: [
          {
            ...sendEmailCall,
            args: { ...sendEmailCall.args, body: { $undefined: true } },
          },
        ],
      },
    });

    // Assert
    expect(score).toBe(0);
  });

  it("returns 0 when expected call is missing", async () => {
    // Act
    const { score } = await toolCallsMatchScorer.run({
      output: { agentReply: "OK", toolCalls: [getWeatherCall] },
      groundTruth: { toolCalls: [sendEmailCall] },
    });

    // Assert
    expect(score).toBe(0);
  });

  it("returns 0 when call is expected twice but made once", async () => {
    // Act
    const { score } = await toolCallsMatchScorer.run({
      output: { agentReply: "OK", toolCalls: [sendEmailCall] },
      groundTruth: { toolCalls: [sendEmailCall, sendEmailCall] },
    });

    // Assert
    expect(score).toBe(0);
  });

  it("returns 0 when expected call has different argument", async () => {
    // Act
    const { score } = await toolCallsMatchScorer.run({
      output: {
        agentReply: "OK",
        toolCalls: [
          {
            ...sendEmailCall,
            args: { ...sendEmailCall.args, subject: "Goodbye" },
          },
        ],
      },
      groundTruth: { toolCalls: [sendEmailCall] },
    });

    // Assert
    expect(score).toBe(0);
  });
});
