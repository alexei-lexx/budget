import { Result } from "effect";
import { Id } from "../../types/id";
import { AgentMessage, AgentTraceMessage } from "../agents/agent";

export interface AssistantInput {
  question: string;
  history?: readonly AgentMessage[];
  isVoiceInput?: boolean;
}

export type AssistantOutput = Result.Result<
  { answer: string; agentTrace: AgentTraceMessage[] },
  { message: string; agentTrace: AgentTraceMessage[] }
>;

export interface AssistantService {
  call(userId: Id, input: AssistantInput): Promise<AssistantOutput>;
}
