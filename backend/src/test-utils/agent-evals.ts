import * as px from "@arizeai/phoenix-client/vitest";
import {
  createClassificationEvaluator,
  createEvaluator,
} from "@arizeai/phoenix-evals";
import { faker } from "@faker-js/faker";
import { getBufferString } from "@langchain/core/messages";
import { createTrajectoryMatchEvaluator } from "agentevals";
import { AIMessage, BaseMessage, HumanMessage } from "langchain";
import { expect } from "vitest";
import { z } from "zod";
import { DEFAULT_LANGCHAIN_MODEL_ID } from "../dependencies/ai-defaults";
import { agentContextSchema } from "../langchain/agents/agent-context";
import {
  JUDGE_PROMPT_TEMPLATE,
  JUDGE_RATING_SCORES,
  judgeModel,
  judgeModelId,
} from "../mastra/evals/judge";
import { seedDatabase, testId } from "../mastra/evals/seed-database";
import { AccountData } from "../models/account";
import { CategoryData } from "../models/category";
import { TransactionData } from "../models/transaction";
import { CREATE_TRANSACTION_TOOL_NAME } from "../ports/agents/agent";
import { Id } from "../types/id";
import { requireEnv } from "../utils/require-env";

export { judgeModelId, testId };

export const agentModelId = requireEnv(
  "LANGCHAIN_MODEL_ID",
  DEFAULT_LANGCHAIN_MODEL_ID,
);

// Optional, random name when not set, e.g. "dolores-illo-est".
// The name must be unique for each run.
// experimentName comes from patches/@arizeai+phoenix-client+8.0.3.patch.
export const experimentName =
  process.env["EVAL_EXPERIMENT_NAME"] ?? faker.lorem.slug();

// Type aliases, not interfaces: Phoenix types need index signature (KVMap).
// Only type aliases get it implicitly.
// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
type TestInput = {
  message: string;
  accounts: Partial<AccountData>[];
  categories?: Partial<CategoryData>[];
  transactions?: Partial<TransactionData>[];
  isVoiceInput?: boolean;
};

// eslint-disable-next-line @typescript-eslint/consistent-type-definitions
type TestExpectedToolCalls = {
  toolCalls: {
    name: string;
    args: Record<string, unknown>;
  }[];
};

// Records trajectory match as named Phoenix score with evaluator trace.
// Phoenix score is number, so boolean match becomes 1 or 0.
const toolCallsEvaluator = createEvaluator<{
  output: BaseMessage[];
  expected: TestExpectedToolCalls;
}>(
  async ({
    output,
    expected,
  }: {
    output: BaseMessage[];
    expected: TestExpectedToolCalls;
  }) => {
    // Agent may call tools with more args than reference lists.
    // Compares only args listed in reference tool calls.
    const toolArgsToCompare: Record<string, string[]> = {};
    for (const toolCall of expected.toolCalls) {
      toolArgsToCompare[toolCall.name] = Object.keys(toolCall.args);
    }

    const evaluator = createTrajectoryMatchEvaluator({
      trajectoryMatchMode: "superset",
      toolArgsMatchOverrides: toolArgsToCompare,
    });

    const result = await evaluator({
      outputs: output,
      referenceOutputs: [
        new AIMessage({
          tool_calls: expected.toolCalls.map((toolCall) => ({
            ...toolCall,
            id: "required-dummy-id",
          })),
        }),
      ],
    });

    return result.score === true ? 1 : 0;
  },
  { name: "tool_calls_match", kind: "CODE" },
);

// Gives 1 when agent does not call create transaction tool, otherwise 0
const noTransactionEvaluator = createEvaluator<{ output: BaseMessage[] }>(
  ({ output }: { output: BaseMessage[] }) => {
    const toolNames = output
      .filter(AIMessage.isInstance)
      .flatMap((message) => message.tool_calls ?? [])
      .map((toolCall) => toolCall.name);

    return toolNames.includes(CREATE_TRANSACTION_TOOL_NAME) ? 0 : 1;
  },
  { name: "no_transaction_created", kind: "CODE" },
);

// Judge rates trajectory against criteria on 1 to 5 scale.
const judgeEvaluator = createClassificationEvaluator<{
  criteria: string;
  trajectory: string;
}>({
  name: "judge_rating",
  // Type assertion: phoenix-evals pins ai 7.0.152 with @ai-sdk/provider 4.0.33.
  // Registry gives model of @ai-sdk/provider 4.0.37.
  // Only stream part types differ, and judge does not stream.
  model: judgeModel as unknown as Parameters<
    typeof createClassificationEvaluator
  >[0]["model"],
  choices: JUDGE_RATING_SCORES,
  promptTemplate: JUDGE_PROMPT_TEMPLATE,
});

// Agent and state of eval suite
interface EvalSuite {
  agent: {
    invoke(
      state: { messages: BaseMessage[] },
      config: { context: z.input<typeof agentContextSchema> },
    ): Promise<{ messages: BaseMessage[] }>;
  };
  context: { userId: string; today: string };
  userId: Id;
}

// Case data from px.test
interface EvalCase<TExpected> {
  input: TestInput;
  expected?: TExpected;
}

// Seeds database, runs agent, and scores tool calls against expected ones
export async function testAgentToolCalls(
  { agent, context, userId }: EvalSuite,
  { input, expected }: EvalCase<TestExpectedToolCalls>,
) {
  // Arrange
  await seedDatabase(input, userId);

  // Act
  const response = await agent.invoke(
    { messages: [new HumanMessage(input.message)] },
    { context: { ...context, isVoiceInput: input.isVoiceInput } },
  );
  px.logOutput({ answer: response.messages.at(-1)?.text });

  // Assert
  const { score } = await px.evaluate(toolCallsEvaluator, {
    output: response.messages,
    expected: expected ?? { toolCalls: [] },
  });

  expect(score).toBe(1);
}

// Seeds database, runs agent, and lets judge rate trajectory against criteria
export async function testAgentWithJudge(
  { agent, context, userId }: EvalSuite,
  {
    input,
    expected,
  }: EvalCase<{
    criteria: string;
  }>,
) {
  // Arrange
  await seedDatabase(input, userId);

  // Act
  const response = await agent.invoke(
    { messages: [new HumanMessage(input.message)] },
    { context },
  );
  px.logOutput({ answer: response.messages.at(-1)?.text });

  // Assert
  const { score } = await px.evaluate(judgeEvaluator, {
    criteria: expected?.criteria,
    trajectory: getBufferString(response.messages),
  });

  expect(score).toBe(1);
}

// Seeds database, runs agent, and checks that agent creates no transaction
export async function testAgentNoTransactionCreated(
  { agent, context, userId }: EvalSuite,
  { input }: EvalCase<unknown>,
) {
  // Arrange
  await seedDatabase(input, userId);

  // Act
  const response = await agent.invoke(
    { messages: [new HumanMessage(input.message)] },
    { context: { ...context, isVoiceInput: input.isVoiceInput } },
  );
  px.logOutput({ answer: response.messages.at(-1)?.text });

  // Assert
  const { score } = await px.evaluate(noTransactionEvaluator, {
    output: response.messages,
  });

  expect(score).toBe(1);
}
