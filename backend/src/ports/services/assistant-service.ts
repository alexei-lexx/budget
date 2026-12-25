import { Result } from "effect";
import { Id } from "../../types/id";
import { AgentTraceMessage } from "./agent-trace";

/**
 * Service layer message from an earlier turn of the conversation
 */
export interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AssistantInput {
  question: string;
  history?: readonly ConversationMessage[];
  isVoiceInput?: boolean;
}

export type AssistantOutput = Result.Result<
  { answer: string; agentTrace: AgentTraceMessage[] },
  { message: string; agentTrace: AgentTraceMessage[] }
>;

export interface AssistantService {
  call(userId: Id, input: AssistantInput): Promise<AssistantOutput>;
}
