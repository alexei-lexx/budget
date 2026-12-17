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

// Union type for future extensibility
export type BackgroundJob = TelegramMessageJob;

export interface BackgroundJobDispatcher {
  dispatch(job: BackgroundJob): Promise<void>;
}
