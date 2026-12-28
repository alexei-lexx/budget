import { describe, expect, it } from "vitest";
import { toDateString } from "../../types/date-string";
import {
  VOICE_INPUT_SUBPROMPT,
  createSystemPrompt,
} from "./create-transaction-prompt";

describe("createSystemPrompt", () => {
  const today = toDateString("2000-01-02");

  // Happy path

  it("includes today's date", () => {
    // Act
    const prompt = createSystemPrompt({ today, isVoiceInput: false });

    // Assert
    expect(prompt).toContain("Today is 2000-01-02.");
  });

  it("includes voice input rules when isVoiceInput is true", () => {
    // Act
    const prompt = createSystemPrompt({ today, isVoiceInput: true });

    // Assert
    expect(prompt).toContain(VOICE_INPUT_SUBPROMPT);
  });

  it("does not include voice input rules when isVoiceInput is false", () => {
    // Act
    const prompt = createSystemPrompt({ today, isVoiceInput: false });

    // Assert
    expect(prompt).not.toContain(VOICE_INPUT_SUBPROMPT);
  });
});
