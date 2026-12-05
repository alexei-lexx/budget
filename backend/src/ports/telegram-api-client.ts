import { Result } from "effect";

export interface TelegramApiClient {
  getWebhookInfo(
    token: string,
  ): Promise<Result.Result<{ url: string }, string>>;
  setWebhook(params: {
    token: string;
    url: string;
    secretToken: string;
  }): Promise<Result.Result<void, string>>;
  deleteWebhook(token: string): Promise<Result.Result<void, string>>;
  sendMessage(params: {
    token: string;
    chatId: number;
    text: string;
  }): Promise<Result.Result<void, string>>;
}
