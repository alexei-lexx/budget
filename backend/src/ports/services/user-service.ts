import { Result } from "effect";
import { User } from "../../models/user";
import { Id } from "../../types/id";

export interface UserSettingsData {
  interfaceLanguage: string;
  transactionPatternsLimit: number;
  voiceInputLanguage?: string;
  mcpToken: string;
}

export interface UserService {
  getByEmail(email: string): Promise<Result.Result<User, string>>;
  getByMcpToken(token: string): Promise<Result.Result<User, string>>;
  getSettings(userId: Id): Promise<Result.Result<UserSettingsData, string>>;
  findMany(): Promise<Result.Result<User[], string>>;
  findOrCreateByEmail(email: string): Promise<Result.Result<User, string>>;
  updateSettings(input: {
    userId: Id;
    interfaceLanguage?: string;
    transactionPatternsLimit?: number;
    voiceInputLanguage?: string;
  }): Promise<Result.Result<UserSettingsData, string>>;
  regenerateMcpToken(
    userId: Id,
  ): Promise<Result.Result<UserSettingsData, string>>;
}
