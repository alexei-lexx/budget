import { describe, expect, it } from "vitest";
import { noForbiddenToolsScorer } from "./no-forbidden-tools";

const sendEmailCall = { name: "send_email", args: {} };
const getWeatherCall = { name: "get_weather", args: {} };

describe("noForbiddenToolsScorer", () => {
  // Happy path

  it("returns 1 when agent calls no forbidden tool", async () => {
    // Act
    const { score } = await noForbiddenToolsScorer.run({
      output: { agentReply: "OK", toolCalls: [getWeatherCall] },
      groundTruth: { forbiddenTools: [sendEmailCall.name] },
    });

    // Assert
    expect(score).toBe(1);
  });

  it("returns 0 when agent calls forbidden tool", async () => {
    // Act
    const { score } = await noForbiddenToolsScorer.run({
      output: { agentReply: "OK", toolCalls: [getWeatherCall, sendEmailCall] },
      groundTruth: { forbiddenTools: [sendEmailCall.name] },
    });

    // Assert
    expect(score).toBe(0);
  });
});
