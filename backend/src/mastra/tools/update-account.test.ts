import { RequestContext } from "@mastra/core/request-context";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { toAccountDto } from "../../agent-dtos/account-dto";
import { AccountService } from "../../ports/services/account-service";
import { fakeAccount } from "../../test-utils/models/account-fakes";
import { createMockAccountService } from "../../test-utils/services/account-service-mocks";
import { Id, generateId } from "../../types/id";
import { UpdateAccountInput, createUpdateAccountTool } from "./update-account";

describe("createUpdateAccountTool", () => {
  const userId = generateId();
  const requestContext = new RequestContext<{ userId: Id }>([
    ["userId", userId],
  ]);
  const id = generateId();
  const validInput: UpdateAccountInput = { id, name: "Renamed" };

  let mockAccountService: Mocked<AccountService>;
  let tool: ReturnType<typeof createUpdateAccountTool>;

  beforeEach(() => {
    mockAccountService = createMockAccountService();
    tool = createUpdateAccountTool({ accountService: mockAccountService });
  });

  // Happy path

  it("returns tool with correct name", () => {
    expect(tool.id).toBe("update_account");
  });

  it("updates name", async () => {
    // Arrange
    const updated = fakeAccount();
    // Updates account.
    mockAccountService.update.mockResolvedValue(Result.succeed(updated));

    // Act
    const output = await tool.execute?.(
      { id, name: "Renamed" },
      { requestContext },
    );

    // Assert
    expect(output).toEqual({
      data: toAccountDto(updated),
      success: true,
    });

    expect(mockAccountService.update).toHaveBeenCalledExactlyOnceWith({
      id,
      userId,
      input: { name: "Renamed" },
    });
  });

  it("updates currency", async () => {
    // Arrange
    const updated = fakeAccount();
    // Updates account.
    mockAccountService.update.mockResolvedValue(Result.succeed(updated));

    // Act
    const output = await tool.execute?.(
      { id, currency: "EUR" },
      { requestContext },
    );

    // Assert
    expect(output).toEqual({
      data: toAccountDto(updated),
      success: true,
    });

    expect(mockAccountService.update).toHaveBeenCalledExactlyOnceWith({
      id,
      userId,
      input: { currency: "EUR" },
    });
  });

  it("updates name and currency", async () => {
    // Arrange
    const updated = fakeAccount();
    // Updates account.
    mockAccountService.update.mockResolvedValue(Result.succeed(updated));

    // Act
    const output = await tool.execute?.(
      { id, name: "Renamed", currency: "EUR" },
      { requestContext },
    );

    // Assert
    expect(output).toEqual({
      data: toAccountDto(updated),
      success: true,
    });

    expect(mockAccountService.update).toHaveBeenCalledExactlyOnceWith({
      id,
      userId,
      input: { name: "Renamed", currency: "EUR" },
    });
  });

  // Validation failures

  it("fails when user ID is not valid UUID", async () => {
    // Arrange
    const invalidContext = new RequestContext<{ userId: Id }>();
    // Accepts invalid user ID, unlike typed set().
    invalidContext.setRaw("userId", "not-a-uuid");

    // Act
    const output = await tool.execute?.(validInput, {
      requestContext: invalidContext,
    });

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: { fields: { userId: { errors: ["Invalid UUID"] } } },
    });

    expect(mockAccountService.update).not.toHaveBeenCalled();
  });

  it("fails when input has initialBalance", async () => {
    // Arrange
    const input = { ...validInput, initialBalance: 1000 };

    // Act
    const output = await tool.execute?.(input, { requestContext });

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: { errors: [expect.stringContaining("initialBalance")] },
    });

    expect(mockAccountService.update).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails when service returns failure", async () => {
    // Arrange
    // Returns failure.
    mockAccountService.update.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    // Act
    const output = await tool.execute?.(validInput, { requestContext });

    // Assert
    expect(output).toEqual({ error: "Something went wrong", success: false });
  });
});
