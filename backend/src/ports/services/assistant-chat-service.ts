import { Result } from "effect";
import { Id } from "../../types/id";
import { AgentTraceMessage } from "../agents/agent";

export interface AssistantChatInput {
  question: string;
  isVoiceInput?: boolean;
  sessionId?: Id;
}

export interface AssistantChatData {
  agentTrace: AgentTraceMessage[];
  answer: string;
  sessionId: Id;
}

// sessionId is included on both success and failure
// so the caller can continue the same session on retry,
// without needing to independently persist it client-side.
export interface AssistantChatError {
  agentTrace: AgentTraceMessage[];
  message: string;
  sessionId: Id;
}

export type AssistantChatOutput = Result.Result<
  AssistantChatData,
  AssistantChatError
>;

export interface AssistantChatService {
  call(userId: Id, input: AssistantChatInput): Promise<AssistantChatOutput>;
}
