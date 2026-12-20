import { Result } from "effect";
import { ModelError } from "../models/model-error";
import { User } from "../models/user";
import { UserRepository } from "../ports/repositories/user-repository";
import { UserService, UserSettingsData } from "../ports/services/user-service";
import { Id } from "../types/id";
import {
  DEFAULT_INTERFACE_LANGUAGE,
  isSupportedInterfaceLanguage,
} from "../types/language";
import {
  DEFAULT_TRANSACTION_PATTERNS_LIMIT,
  MAX_TRANSACTION_PATTERNS_LIMIT,
  MIN_TRANSACTION_PATTERNS_LIMIT,
} from "./transaction-service";

export class UserServiceImpl implements UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async getByEmail(email: string): Promise<Result.Result<User, string>> {
    if (!email) {
      return Result.fail("Email is required");
    }

    const user = await this.userRepository.findOneByEmail(email);

    if (!user) {
      return Result.fail("User not found");
    }

    return Result.succeed(user);
  }

  async getByMcpToken(token: string): Promise<Result.Result<User, string>> {
    if (!token) {
      return Result.fail("MCP token is required");
    }

    const user = await this.userRepository.findOneByMcpToken(token);

    if (!user) {
      return Result.fail("User not found");
    }

    return Result.succeed(user);
  }

  async getSettings(
    userId: Id,
  ): Promise<Result.Result<UserSettingsData, string>> {
    const user = await this.userRepository.findOneById(userId);

    if (!user) {
      return Result.fail("User not found");
    }

    return Result.succeed(this.buildSettingsData(user));
  }

  async findMany(): Promise<Result.Result<User[], string>> {
    return Result.succeed(await this.userRepository.findMany());
  }

  async findOrCreateByEmail(
    email: string,
  ): Promise<Result.Result<User, string>> {
    const existing = await this.userRepository.findOneByEmail(email);

    if (existing) {
      return Result.succeed(existing);
    }

    const userResult = Result.try({
      try: () => User.create({ email }),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(userResult)) return userResult;

    const user = userResult.success;
    await this.userRepository.create(user);
    return Result.succeed(user);
  }

  async updateSettings({
    userId,
    interfaceLanguage,
    transactionPatternsLimit,
    voiceInputLanguage,
  }: {
    userId: Id;
    interfaceLanguage?: string;
    transactionPatternsLimit?: number;
    voiceInputLanguage?: string;
  }): Promise<Result.Result<UserSettingsData, string>> {
    if (
      transactionPatternsLimit !== undefined &&
      (!Number.isInteger(transactionPatternsLimit) ||
        transactionPatternsLimit < MIN_TRANSACTION_PATTERNS_LIMIT ||
        transactionPatternsLimit > MAX_TRANSACTION_PATTERNS_LIMIT)
    ) {
      return Result.fail(
        `Transaction patterns limit must be an integer between ${MIN_TRANSACTION_PATTERNS_LIMIT} and ${MAX_TRANSACTION_PATTERNS_LIMIT}`,
      );
    }

    if (
      interfaceLanguage !== undefined &&
      !isSupportedInterfaceLanguage(interfaceLanguage)
    ) {
      return Result.fail(
        `Unsupported interface language: ${interfaceLanguage}`,
      );
    }

    const user = await this.userRepository.findOneById(userId);

    if (!user) {
      return Result.fail("User not found");
    }

    const updatedUserResult = Result.try({
      try: () =>
        user.update({
          interfaceLanguage,
          transactionPatternsLimit,
          voiceInputLanguage,
        }),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(updatedUserResult))
      return Result.fail(updatedUserResult.failure);

    const updatedUser = updatedUserResult.success;
    await this.userRepository.update(updatedUser);

    return Result.succeed(this.buildSettingsData(updatedUser));
  }

  async regenerateMcpToken(
    userId: Id,
  ): Promise<Result.Result<UserSettingsData, string>> {
    const user = await this.userRepository.findOneById(userId);

    if (!user) {
      return Result.fail("User not found");
    }

    const updatedUserResult = Result.try({
      try: () => user.regenerateMcpToken(),
      catch: (error) => {
        if (error instanceof ModelError) return error.message;
        throw error;
      },
    });
    if (Result.isFailure(updatedUserResult))
      return Result.fail(updatedUserResult.failure);

    const updatedUser = updatedUserResult.success;
    await this.userRepository.update(updatedUser);

    return Result.succeed(this.buildSettingsData(updatedUser));
  }

  private buildSettingsData(user: User) {
    return {
      interfaceLanguage: user.interfaceLanguage ?? DEFAULT_INTERFACE_LANGUAGE,
      mcpToken: user.mcpToken,
      transactionPatternsLimit:
        user.transactionPatternsLimit ?? DEFAULT_TRANSACTION_PATTERNS_LIMIT,
      voiceInputLanguage: user.voiceInputLanguage,
    };
  }
}
