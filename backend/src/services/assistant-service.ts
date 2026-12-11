import { Result } from "effect";
import { Temporal } from "temporal-polyfill";
import {
  Agent,
  AgentContext,
  AgentMessage,
  AgentTraceMessage,
} from "../ports/agent-types";
import { toDateString } from "../types/date-string";

export interface AssistantInput {
  question: string;
  history?: readonly AgentMessage[];
  isVoiceInput?: boolean;
}

type AssistantOutput = Result.Result<
  { answer: string; agentTrace: AgentTraceMessage[] },
  { message: string; agentTrace: AgentTraceMessage[] }
>;

export interface AssistantService {
  call(userId: string, input: AssistantInput): Promise<AssistantOutput>;
}

export class AssistantServiceImpl implements AssistantService {
  constructor(private assistantAgent: Agent<AgentContext>) {}

  async call(userId: string, input: AssistantInput): Promise<AssistantOutput> {
    if (!userId) {
      return Result.fail({ message: "User ID is required", agentTrace: [] });
    }

    const normalizedQuestion = input.question.trim();
    if (!normalizedQuestion) {
      return Result.fail({ message: "Question is required", agentTrace: [] });
    }

    const historyMessages: readonly AgentMessage[] = input.history ?? [];
    const currentMessage: AgentMessage = {
      role: "user",
      content: `My question: ${normalizedQuestion}`,
    };
    const messages = [...historyMessages, currentMessage].map((message) => ({
      role: message.role,
      content: message.content,
    }));

    const response = await this.assistantAgent.invoke(
      { messages },
      {
        context: {
          isVoiceInput: input.isVoiceInput ?? false,
          today: toDateString(Temporal.Now.plainDateISO().toString()),
          userId,
        },
      },
    );

    const { answer: rawAnswer, agentTrace } = response;
    const answer = rawAnswer?.trim();

    if (!answer) {
      return Result.fail({
        message: "Empty response",
        agentTrace,
      });
    }

    return Result.succeed({
      answer,
      agentTrace,
    });
  }
}
