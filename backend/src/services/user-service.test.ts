import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { UserRepository } from "../ports/repositories/user-repository";
import { fakeUser } from "../test-utils/models/user-fakes";
import { createMockUserRepository } from "../test-utils/repositories/user-repository-mocks";
import { generateId } from "../types/id";
import {
  DEFAULT_TRANSACTION_PATTERNS_LIMIT,
  MAX_TRANSACTION_PATTERNS_LIMIT,
  MIN_TRANSACTION_PATTERNS_LIMIT,
} from "./transaction-service";
import { UserServiceImpl } from "./user-service";

describe("UserService", () => {
  let service: UserServiceImpl;
  let mockUserRepository: Mocked<UserRepository>;

  beforeEach(() => {
    mockUserRepository = createMockUserRepository();
    service = new UserServiceImpl(mockUserRepository);
  });

  describe("getByEmail", () => {
    // Happy path

    it("returns user with matching email", async () => {
      // Arrange
      const user = fakeUser({ email: "user@example.com" });
      // Finds user by email.
      mockUserRepository.findOneByEmail.mockResolvedValue(user);

      // Act
      const result = await service.getByEmail("user@example.com");

      // Assert
      expect(result).toEqual(Result.succeed(user));
      expect(mockUserRepository.findOneByEmail).toHaveBeenCalledWith(
        "user@example.com",
      );
    });

    // Validation failures

    it("fails when email is empty", async () => {
      // Act
      const result = await service.getByEmail("");

      // Assert
      expect(result).toEqual(Result.fail("Email is required"));
      expect(mockUserRepository.findOneByEmail).not.toHaveBeenCalled();
    });

    it("fails when no user matches email", async () => {
      // Arrange
      // Finds no user by email.
      mockUserRepository.findOneByEmail.mockResolvedValue(null);

      // Act
      const result = await service.getByEmail("user@example.com");

      // Assert
      expect(result).toEqual(Result.fail("User not found"));
      expect(mockUserRepository.findOneByEmail).toHaveBeenCalledWith(
        "user@example.com",
      );
    });

    // Dependency failures

    it("propagates error when repository throws", async () => {
      // Arrange
      // Repository throws on database error.
      mockUserRepository.findOneByEmail.mockRejectedValue(
        new Error("Something went wrong"),
      );

      // Act & Assert
      await expect(service.getByEmail("user@example.com")).rejects.toThrow(
        "Something went wrong",
      );
    });
  });

  describe("getByMcpToken", () => {
    // Happy path

    it("returns user with matching token", async () => {
      // Arrange
      const user = fakeUser({ mcpToken: "token-1" });
      // Finds user by token.
      mockUserRepository.findOneByMcpToken.mockResolvedValue(user);

      // Act
      const result = await service.getByMcpToken("token-1");

      // Assert
      expect(result).toEqual(Result.succeed(user));
      expect(mockUserRepository.findOneByMcpToken).toHaveBeenCalledWith(
        "token-1",
      );
    });

    // Validation failures

    it("fails when token is empty", async () => {
      // Act
      const result = await service.getByMcpToken("");

      // Assert
      expect(result).toEqual(Result.fail("MCP token is required"));
      expect(mockUserRepository.findOneByMcpToken).not.toHaveBeenCalled();
    });

    it("fails when no user matches token", async () => {
      // Arrange
      // Finds no user by token.
      mockUserRepository.findOneByMcpToken.mockResolvedValue(null);

      // Act
      const result = await service.getByMcpToken("token-1");

      // Assert
      expect(result).toEqual(Result.fail("User not found"));
      expect(mockUserRepository.findOneByMcpToken).toHaveBeenCalledWith(
        "token-1",
      );
    });

    // Dependency failures

    it("propagates error when repository throws", async () => {
      // Arrange
      // Repository throws on database error.
      mockUserRepository.findOneByMcpToken.mockRejectedValue(
        new Error("Something went wrong"),
      );

      // Act & Assert
      await expect(service.getByMcpToken("token-1")).rejects.toThrow(
        "Something went wrong",
      );
    });
  });

  describe("getSettings", () => {
    // Happy path

    it("returns settings for existing user", async () => {
      // Arrange
      const userId = generateId();
      const user = fakeUser({
        id: userId,
        interfaceLanguage: "de",
        mcpToken: "token-1",
        transactionPatternsLimit: 5,
        voiceInputLanguage: "pl-PL",
      });
      // Returns user with saved settings
      mockUserRepository.findOneById.mockResolvedValue(user);

      // Act
      const result = await service.getSettings(userId);

      // Assert
      expect(result).toEqual(
        Result.succeed({
          interfaceLanguage: "de",
          mcpToken: "token-1",
          transactionPatternsLimit: 5,
          voiceInputLanguage: "pl-PL",
        }),
      );
      expect(mockUserRepository.findOneById).toHaveBeenCalledWith(userId);
    });

    it("returns defaults when no settings are saved", async () => {
      // Arrange
      const userId = generateId();
      const user = fakeUser({ id: userId, mcpToken: "token-1" });
      // Returns user without saved settings
      mockUserRepository.findOneById.mockResolvedValue(user);

      // Act
      const result = await service.getSettings(userId);

      // Assert
      expect(result).toEqual(
        Result.succeed({
          interfaceLanguage: "en",
          mcpToken: "token-1",
          transactionPatternsLimit: DEFAULT_TRANSACTION_PATTERNS_LIMIT,
          voiceInputLanguage: undefined,
        }),
      );
      expect(mockUserRepository.findOneById).toHaveBeenCalledWith(userId);
    });

    // Validation failures

    it("returns failure when user is not found", async () => {
      // Arrange
      const userId = generateId();
      // Returns no user for given id
      mockUserRepository.findOneById.mockResolvedValue(null);

      // Act
      const result = await service.getSettings(userId);

      // Assert
      expect(result).toEqual(Result.fail("User not found"));
      expect(mockUserRepository.findOneById).toHaveBeenCalledWith(userId);
    });
  });

  describe("findMany", () => {
    // Happy path

    it("returns all users", async () => {
      // Arrange
      const users = [fakeUser(), fakeUser()];
      // Returns stored users
      mockUserRepository.findMany.mockResolvedValue(users);

      // Act
      const result = await service.findMany();

      // Assert
      expect(result).toEqual(Result.succeed(users));
      expect(mockUserRepository.findMany).toHaveBeenCalledWith();
    });
  });

  describe("findOrCreateByEmail", () => {
    // Happy path

    it("returns existing user when email exists", async () => {
      // Arrange
      const user = fakeUser({ email: "user@example.com" });
      mockUserRepository.findOneByEmail.mockResolvedValue(user);

      // Act
      const result = await service.findOrCreateByEmail("user@example.com");

      // Assert
      expect(result).toEqual(Result.succeed(user));
      expect(mockUserRepository.findOneByEmail).toHaveBeenCalledWith(
        "user@example.com",
      );
      expect(mockUserRepository.create).not.toHaveBeenCalled();
    });

    it("creates user when email does not exist", async () => {
      // Arrange
      mockUserRepository.findOneByEmail.mockResolvedValue(null);
      mockUserRepository.create.mockResolvedValue(undefined);

      // Act
      const result = await service.findOrCreateByEmail("new@example.com");

      // Assert
      expect(result).toEqual(
        Result.succeed(
          expect.objectContaining({
            email: "new@example.com",
          }),
        ),
      );
      expect(mockUserRepository.findOneByEmail).toHaveBeenCalledWith(
        "new@example.com",
      );
      expect(mockUserRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          email: "new@example.com",
        }),
      );
    });
  });

  describe("updateSettings", () => {
    // Happy path

    it("updates interfaceLanguage", async () => {
      // Arrange
      const userId = generateId();
      mockUserRepository.findOneById.mockResolvedValue(
        fakeUser({ id: userId, mcpToken: "token-1" }),
      );
      mockUserRepository.update.mockResolvedValue(undefined);

      // Act
      const result = await service.updateSettings({
        userId,
        interfaceLanguage: "de",
      });

      // Assert
      expect(result).toEqual(
        Result.succeed({
          interfaceLanguage: "de",
          mcpToken: "token-1",
          transactionPatternsLimit: DEFAULT_TRANSACTION_PATTERNS_LIMIT,
          voiceInputLanguage: undefined,
        }),
      );
      expect(mockUserRepository.findOneById).toHaveBeenCalledWith(userId);
      expect(mockUserRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({ interfaceLanguage: "de" }),
      );
    });

    it("updates voiceInputLanguage", async () => {
      // Arrange
      const userId = generateId();
      mockUserRepository.findOneById.mockResolvedValue(
        fakeUser({ id: userId, mcpToken: "token-1" }),
      );
      mockUserRepository.update.mockResolvedValue(undefined);

      // Act
      const result = await service.updateSettings({
        userId,
        voiceInputLanguage: "de-DE",
      });

      // Assert
      expect(result).toEqual(
        Result.succeed({
          interfaceLanguage: "en",
          mcpToken: "token-1",
          transactionPatternsLimit: DEFAULT_TRANSACTION_PATTERNS_LIMIT,
          voiceInputLanguage: "de-DE",
        }),
      );
      expect(mockUserRepository.findOneById).toHaveBeenCalledWith(userId);
      expect(mockUserRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({ voiceInputLanguage: "de-DE" }),
      );
    });

    it("updates transactionPatternsLimit", async () => {
      // Arrange
      const userId = generateId();
      mockUserRepository.findOneById.mockResolvedValue(
        fakeUser({ id: userId, mcpToken: "token-1" }),
      );
      mockUserRepository.update.mockResolvedValue(undefined);

      // Act
      const result = await service.updateSettings({
        userId,
        transactionPatternsLimit: 7,
      });

      // Assert
      expect(result).toEqual(
        Result.succeed({
          interfaceLanguage: "en",
          mcpToken: "token-1",
          transactionPatternsLimit: 7,
          voiceInputLanguage: undefined,
        }),
      );
      expect(mockUserRepository.findOneById).toHaveBeenCalledWith(userId);
      expect(mockUserRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({ transactionPatternsLimit: 7 }),
      );
    });

    it("updates all fields at once", async () => {
      // Arrange
      const userId = generateId();
      mockUserRepository.findOneById.mockResolvedValue(
        fakeUser({ id: userId, mcpToken: "token-1" }),
      );
      mockUserRepository.update.mockResolvedValue(undefined);

      // Act
      const result = await service.updateSettings({
        userId,
        interfaceLanguage: "de",
        transactionPatternsLimit: 5,
        voiceInputLanguage: "en-US",
      });

      // Assert
      expect(result).toEqual(
        Result.succeed({
          interfaceLanguage: "de",
          mcpToken: "token-1",
          transactionPatternsLimit: 5,
          voiceInputLanguage: "en-US",
        }),
      );
      expect(mockUserRepository.findOneById).toHaveBeenCalledWith(userId);
      expect(mockUserRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({
          interfaceLanguage: "de",
          transactionPatternsLimit: 5,
          voiceInputLanguage: "en-US",
        }),
      );
    });

    // Validation failures

    it("returns failure when user is not found", async () => {
      // Arrange
      mockUserRepository.findOneById.mockResolvedValue(null);

      // Act
      const result = await service.updateSettings({
        userId: generateId(),
        voiceInputLanguage: "en-US",
      });

      // Assert
      expect(result).toEqual(Result.fail("User not found"));
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it("returns failure when interfaceLanguage is unsupported", async () => {
      // Act
      const result = await service.updateSettings({
        userId: generateId(),
        interfaceLanguage: "fr",
      });

      // Assert
      expect(result).toEqual(Result.fail("Unsupported interface language: fr"));
      expect(mockUserRepository.findOneById).not.toHaveBeenCalled();
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it("returns failure when transactionPatternsLimit is below minimum", async () => {
      // Act
      const result = await service.updateSettings({
        userId: generateId(),
        transactionPatternsLimit: MIN_TRANSACTION_PATTERNS_LIMIT - 1,
      });

      // Assert
      expect(result).toEqual(
        Result.fail(
          `Transaction patterns limit must be an integer between ${MIN_TRANSACTION_PATTERNS_LIMIT} and ${MAX_TRANSACTION_PATTERNS_LIMIT}`,
        ),
      );
      expect(mockUserRepository.findOneById).not.toHaveBeenCalled();
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it("returns failure when transactionPatternsLimit is above maximum", async () => {
      // Act
      const result = await service.updateSettings({
        userId: generateId(),
        transactionPatternsLimit: MAX_TRANSACTION_PATTERNS_LIMIT + 1,
      });

      // Assert
      expect(result).toEqual(
        Result.fail(
          `Transaction patterns limit must be an integer between ${MIN_TRANSACTION_PATTERNS_LIMIT} and ${MAX_TRANSACTION_PATTERNS_LIMIT}`,
        ),
      );
      expect(mockUserRepository.findOneById).not.toHaveBeenCalled();
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it("returns failure when transactionPatternsLimit is not an integer", async () => {
      // Act
      const result = await service.updateSettings({
        userId: generateId(),
        transactionPatternsLimit: 2.5,
      });

      // Assert
      expect(result).toEqual(
        Result.fail(
          `Transaction patterns limit must be an integer between ${MIN_TRANSACTION_PATTERNS_LIMIT} and ${MAX_TRANSACTION_PATTERNS_LIMIT}`,
        ),
      );
      expect(mockUserRepository.findOneById).not.toHaveBeenCalled();
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });
  });

  describe("regenerateMcpToken", () => {
    // Happy path

    it("persists new token", async () => {
      // Arrange
      const userId = generateId();
      const user = fakeUser({ id: userId, mcpToken: "old-token" });
      mockUserRepository.findOneById.mockResolvedValue(user);
      mockUserRepository.update.mockResolvedValue(undefined);

      // Act
      await service.regenerateMcpToken(userId);

      // Assert
      expect(mockUserRepository.findOneById).toHaveBeenCalledWith(userId);
      expect(mockUserRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({ id: userId }),
      );

      const updatedUser = mockUserRepository.update.mock.calls[0]?.[0];
      expect(updatedUser?.mcpToken).not.toBe("");
      expect(updatedUser?.mcpToken).not.toBe("old-token");
    });

    it("returns settings with updated mcpToken", async () => {
      // Arrange
      const userId = generateId();
      const user = fakeUser({ id: userId, mcpToken: "old-token" });
      mockUserRepository.findOneById.mockResolvedValue(user);
      mockUserRepository.update.mockResolvedValue(undefined);

      // Act
      const result = await service.regenerateMcpToken(userId);

      // Assert
      const updatedUser = mockUserRepository.update.mock.calls[0]?.[0];
      expect(result).toEqual(
        Result.succeed(
          expect.objectContaining({
            mcpToken: updatedUser?.mcpToken,
          }),
        ),
      );
    });

    // Validation failures

    it("returns failure when user is not found", async () => {
      // Arrange
      mockUserRepository.findOneById.mockResolvedValue(null);

      // Act
      const result = await service.regenerateMcpToken(generateId());

      // Assert
      expect(result).toEqual(Result.fail("User not found"));
      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });
  });
});
