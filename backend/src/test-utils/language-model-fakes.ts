import { faker } from "@faker-js/faker";
import { MockLanguageModelV4 } from "ai/test";

type LanguageModelResponse = Awaited<
  ReturnType<MockLanguageModelV4["doGenerate"]>
>;

const usage: LanguageModelResponse["usage"] = {
  inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
};

export const fakeTextResponse = (text = "OK"): LanguageModelResponse => ({
  content: [{ type: "text", text }],
  finishReason: { unified: "stop", raw: undefined },
  usage,
  warnings: [],
});

export const fakeToolCallsResponse = (
  toolCalls: { toolName: string; input: unknown }[],
): LanguageModelResponse => ({
  content: toolCalls.map(({ toolName, input }) => ({
    type: "tool-call",
    toolCallId: faker.string.uuid(),
    toolName,
    input: JSON.stringify(input),
  })),
  finishReason: { unified: "tool-calls", raw: undefined },
  usage,
  warnings: [],
});
