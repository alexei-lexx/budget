import { faker } from "@faker-js/faker";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { Logger } from "../ports/providers/logger";
import { TelegramBotService } from "../ports/services/telegram-bot-service";
import { createMockLogger } from "../test-utils/providers/logger-mocks";
import { createMockTelegramBotService } from "../test-utils/services/telegram-bot-service-mocks";
import { createTelegramWebhook } from "./telegram";

const fakeMessageUpdate = () => ({
  update_id: faker.number.int(),
  message: {
    message_id: faker.number.int(),
    chat: { id: faker.number.int() },
    text: faker.lorem.sentence(),
  },
});

describe("createTelegramWebhook", () => {
  let mockLogger: Mocked<Logger>;
  let mockTelegramBotService: Mocked<TelegramBotService>;
  let handleUpdate: ReturnType<typeof createTelegramWebhook>;

  beforeEach(() => {
    mockLogger = createMockLogger();
    mockTelegramBotService = createMockTelegramBotService();

    handleUpdate = createTelegramWebhook({
      logger: mockLogger,
      telegramBotService: mockTelegramBotService,
    });
  });

  // Happy path

  it("accepts message and returns sendChatAction response", async () => {
    // Arrange
    const secretToken = faker.string.uuid();
    const update = fakeMessageUpdate();

    // Accepts message
    mockTelegramBotService.acceptMessage.mockResolvedValue(Result.void);

    // Act
    const response = await handleUpdate({
      secretToken,
      body: JSON.stringify(update),
    });

    // Assert
    expect(response).toEqual({
      statusCode: 200,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        method: "sendChatAction",
        chat_id: update.message.chat.id,
        action: "typing",
      }),
    });
    expect(mockTelegramBotService.acceptMessage).toHaveBeenCalledWith(
      secretToken,
      { chatId: update.message.chat.id, text: update.message.text },
    );
  });

  it("returns OK for update without message", async () => {
    // Act
    const response = await handleUpdate({
      secretToken: faker.string.uuid(),
      body: JSON.stringify({ update_id: faker.number.int() }),
    });

    // Assert
    expect(response).toEqual({ statusCode: 200, body: "OK" });
    expect(mockTelegramBotService.acceptMessage).not.toHaveBeenCalled();
  });

  // Validation failures

  it("fails when secret token is missing", async () => {
    // Act
    const response = await handleUpdate({
      secretToken: undefined,
      body: JSON.stringify(fakeMessageUpdate()),
    });

    // Assert
    expect(response).toEqual({ statusCode: 403, body: "Forbidden" });
    expect(mockTelegramBotService.acceptMessage).not.toHaveBeenCalled();
  });

  it("fails when body is missing", async () => {
    // Act
    const response = await handleUpdate({
      secretToken: faker.string.uuid(),
      body: undefined,
    });

    // Assert
    expect(response).toEqual({ statusCode: 400, body: "Bad Request" });
    expect(mockTelegramBotService.acceptMessage).not.toHaveBeenCalled();
  });

  it("fails when body is not valid update", async () => {
    // Act
    const response = await handleUpdate({
      secretToken: faker.string.uuid(),
      body: JSON.stringify({ message: "not an update" }),
    });

    // Assert
    expect(response).toEqual({ statusCode: 400, body: "Bad Request" });
    expect(mockLogger.error).toHaveBeenCalledWith(
      "Failed to parse request body:",
      expect.anything(),
    );
    expect(mockTelegramBotService.acceptMessage).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails when TelegramBotService fails to accept message", async () => {
    // Arrange
    const update = fakeMessageUpdate();

    // Fails to accept message
    mockTelegramBotService.acceptMessage.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    // Act & Assert
    await expect(
      handleUpdate({
        secretToken: faker.string.uuid(),
        body: JSON.stringify(update),
      }),
    ).rejects.toThrow(
      "Failed to accept Telegram message: Something went wrong",
    );
    expect(mockLogger.error).toHaveBeenCalledWith(
      "Failed to accept Telegram message:",
      "Something went wrong",
    );
  });
});
