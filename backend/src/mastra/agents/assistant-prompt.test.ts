import { describe, expect, it } from "vitest";
import { toDateString } from "../../types/date-string";
import { createSystemPrompt } from "./assistant-prompt";

describe("createSystemPrompt", () => {
  // Happy path

  it("includes today's date", () => {
    // Act
    const prompt = createSystemPrompt({ today: toDateString("2000-01-02") });

    // Assert
    expect(prompt).toContain("Today is 2000-01-02.");
  });
});
