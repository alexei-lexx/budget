import { Result } from "effect";
import { Id } from "../../types/id";

export interface MaskedTelegramBot {
  id: Id;
  maskedToken: string;
}

export interface TelegramBotService {
  findOneConnected(
    userId: Id,
  ): Promise<Result.Result<MaskedTelegramBot | null, string>>;
  test(userId: Id): Promise<Result.Result<boolean, string>>;
  connect(
    userId: Id,
    token: string,
  ): Promise<Result.Result<MaskedTelegramBot, string>>;
  disconnect(userId: Id): Promise<Result.Result<boolean, string>>;
  acceptMessage(
    webhookSecret: string,
    message: { chatId: number; text?: string },
  ): Promise<Result.Result<void, string>>;
}
