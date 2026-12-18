import { Id } from "../../types/id";

export interface TelegramMessageJob {
  type: "telegram-message";
  payload: {
    botId: Id;
    chatId: number;
    text: string | null;
    userId: Id;
  };
}
