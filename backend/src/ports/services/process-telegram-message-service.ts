import { Result } from "effect";
import { Id } from "../../types/id";

export interface ProcessTelegramMessageInput {
  botId: Id;
  chatId: number;
  text: string | null;
  userId: Id;
}

export interface ProcessTelegramMessageService {
  call(
    input: ProcessTelegramMessageInput,
  ): Promise<Result.Result<void, string>>;
}
