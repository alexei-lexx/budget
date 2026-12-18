import { faker } from "@faker-js/faker";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { Logger } from "../ports/providers/logger";
import { ProcessTelegramMessageService } from "../ports/services/process-telegram-message-service";
import { createMockLogger } from "../test-utils/providers/logger-mocks";
import { createMockProcessTelegramMessageService } from "../test-utils/services/process-telegram-message-service-mocks";
import { createJobRouter } from "./job-router";

const fakeTelegramMessageEvent = () => ({
  type: "telegram-message",
  payload: {
    botId: faker.string.uuid(),
    chatId: faker.number.int(),
    text: faker.lorem.sentence(),
    userId: faker.string.uuid(),
  },
});

describe("createJobRouter", () => {
  let mockLogger: Mocked<Logger>;
  let mockProcessTelegramMessageService: Mocked<ProcessTelegramMessageService>;
  let routeJob: ReturnType<typeof createJobRouter>;

  beforeEach(() => {
    mockLogger = createMockLogger();
    mockProcessTelegramMessageService =
      createMockProcessTelegramMessageService();

    routeJob = createJobRouter({
      logger: mockLogger,
      processTelegramMessageService: mockProcessTelegramMessageService,
    });
  });

  // Happy path

  it("calls ProcessTelegramMessageService for telegram-message job", async () => {
    // Arrange
    const event = fakeTelegramMessageEvent();

    // Processes message
    mockProcessTelegramMessageService.call.mockResolvedValue(Result.void);

    // Act
    await routeJob(event);

    // Assert
    expect(mockProcessTelegramMessageService.call).toHaveBeenCalledWith(
      event.payload,
    );
  });

  // Validation failures

  it("fails when event has unknown type", async () => {
    // Arrange
    const event = { ...fakeTelegramMessageEvent(), type: "unknown" };

    // Act & Assert
    await expect(routeJob(event)).rejects.toThrow();
    expect(mockLogger.error).toHaveBeenCalledWith(
      "Invalid background job event:",
      expect.any(Array),
    );
    expect(mockProcessTelegramMessageService.call).not.toHaveBeenCalled();
  });

  it("fails when payload field is missing", async () => {
    // Arrange
    const { botId: _botId, ...payload } = fakeTelegramMessageEvent().payload;
    const event = { type: "telegram-message", payload };

    // Act & Assert
    await expect(routeJob(event)).rejects.toThrow();
    expect(mockLogger.error).toHaveBeenCalledWith(
      "Invalid background job event:",
      expect.any(Array),
    );
    expect(mockProcessTelegramMessageService.call).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails when ProcessTelegramMessageService returns failure", async () => {
    // Arrange
    const event = fakeTelegramMessageEvent();

    // Fails to process message
    mockProcessTelegramMessageService.call.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    // Act & Assert
    await expect(routeJob(event)).rejects.toThrow("Something went wrong");
    expect(mockLogger.error).toHaveBeenCalledWith(
      "Failed to process telegram message:",
      "Something went wrong",
    );
  });
});
