import { Result } from "effect";
import { ChatMessage, ChatMessageRole } from "../models/chat-message";
import { ModelError } from "../models/model-error";
import { AgentMessage, AgentTraceMessage } from "../ports/agents/agent";
import { ChatMessageRepository } from "../ports/repositories/chat-message-repository";
import { Id, generateId } from "../types/id";
import { AssistantService } from "./assistant-service";

export interface AssistantChatInput {
  question: string;
  isVoiceInput?: boolean;
  sessionId?: Id;
}

interface AssistantChatData {
  agentTrace: AgentTraceMessage[];
  answer: string;
  sessionId: Id;
}

// sessionId is included on both success and failure
// so the caller can continue the same session on retry,
// without needing to independently persist it client-side.
interface AssistantChatError {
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

export class AssistantChatServiceImpl implements AssistantChatService {
  private readonly assistantService: AssistantService;
  private readonly chatMessageRepository: ChatMessageRepository;
  private readonly maxMessages: number;
  private readonly ttlSeconds: number;

  constructor(deps: {
    chatMessageRepository: ChatMessageRepository;
    assistantService: AssistantService;
    maxMessages: number;
    ttlSeconds: number;
  }) {
    this.assistantService = deps.assistantService;
    this.chatMessageRepository = deps.chatMessageRepository;
    this.maxMessages = deps.maxMessages;
    this.ttlSeconds = deps.ttlSeconds;
  }

  async call(
    userId: Id,
    input: AssistantChatInput,
  ): Promise<AssistantChatOutput> {
    const sessionId = input.sessionId ?? generateId();

    // Load history for this session
    const recentMessages =
      await this.chatMessageRepository.findManyRecentBySessionId(
        { userId, sessionId },
        this.maxMessages,
      );

    const roleMap: Record<ChatMessageRole, AgentMessage["role"]> = {
      ASSISTANT: "assistant",
      USER: "user",
    };

    const history: AgentMessage[] = recentMessages
      .toReversed()
      .map((message) => ({
        role: roleMap[message.role],
        content: message.content,
      }));

    // Call AssistantService with history
    const result = await this.assistantService.call(userId, {
      question: input.question,
      history,
      isVoiceInput: input.isVoiceInput,
    });

    if (Result.isFailure(result)) {
      return Result.fail({ ...result.failure, sessionId });
    }

    // Persist user question and assistant answer after successful response
    const userMessageResult = Result.try({
      try: () =>
        ChatMessage.create({
          userId,
          sessionId,
          role: "USER",
          content: input.question,
          ttlSeconds: this.ttlSeconds,
        }),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(userMessageResult)) {
      return Result.fail({
        agentTrace: result.success.agentTrace,
        message: userMessageResult.failure,
        sessionId,
      });
    }
    await this.chatMessageRepository.create(userMessageResult.success);

    const assistantMessageResult = Result.try({
      try: () =>
        ChatMessage.create({
          userId,
          sessionId,
          role: "ASSISTANT",
          content: result.success.answer,
          ttlSeconds: this.ttlSeconds,
        }),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(assistantMessageResult)) {
      return Result.fail({
        agentTrace: result.success.agentTrace,
        message: assistantMessageResult.failure,
        sessionId,
      });
    }
    await this.chatMessageRepository.create(assistantMessageResult.success);

    return Result.succeed({
      answer: result.success.answer,
      agentTrace: result.success.agentTrace,
      sessionId,
    });
  }
}
