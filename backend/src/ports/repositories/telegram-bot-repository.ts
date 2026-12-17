import { TelegramBot } from "../../models/telegram-bot";
import { Id } from "../../types/id";

export interface TelegramBotRepository {
  findOneConnectedByUserId(userId: Id): Promise<TelegramBot | null>;
  findOneConnectedByWebhookSecret(
    webhookSecret: string,
  ): Promise<TelegramBot | null>;
  create(bot: Readonly<TelegramBot>): Promise<void>;
  update(bot: Readonly<TelegramBot>): Promise<TelegramBot>;
}
