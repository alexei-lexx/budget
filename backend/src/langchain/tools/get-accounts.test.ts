import { ToolInputParsingException } from "@langchain/core/tools";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { AccountService } from "../../ports/services/account-service";
import { fakeAccount } from "../../test-utils/models/account-fakes";
import { createMockAccountService } from "../../test-utils/services/account-service-mocks";
import { generateId } from "../../types/id";
import { createGetAccountsTool } from "./get-accounts";

describe("createGetAccountsTool", () => {
  let mockAccountService: Mocked<AccountService>;
  const userId = generateId();

  beforeEach(() => {
    mockAccountService = createMockAccountService();
  });

  it("returns tool with correct name", () => {
    const accountsTool = createGetAccountsTool(mockAccountService);

    expect(accountsTool.name).toBe("get_accounts");
  });

  it("throws when userId in context is not valid UUID", async () => {
    const accountsTool = createGetAccountsTool(mockAccountService);

    await expect(
      accountsTool.invoke(
        { scope: "ALL" },
        { context: { userId: "not-a-uuid" } },
      ),
    ).rejects.toThrow();
  });

  it("calls service", async () => {
    mockAccountService.findMany.mockResolvedValue(Result.succeed([]));

    const accountsTool = createGetAccountsTool(mockAccountService);
    await accountsTool.invoke({ scope: "ARCHIVED" }, { context: { userId } });

    expect(mockAccountService.findMany).toHaveBeenCalledWith(
      userId,
      "ARCHIVED",
    );
  });

  it("returns required fields only", async () => {
    const mockAccounts = [
      fakeAccount({
        userId,
        name: "Checking Account",
        currency: "USD",
        isArchived: false,
      }),
      fakeAccount({
        userId,
        name: "Savings Account",
        currency: "EUR",
        isArchived: true,
      }),
    ];
    mockAccountService.findMany.mockResolvedValue(Result.succeed(mockAccounts));

    const accountsTool = createGetAccountsTool(mockAccountService);
    const result = await accountsTool.invoke(
      { scope: "ALL" },
      { context: { userId } },
    );

    expect(result).toEqual({
      data: [
        {
          id: mockAccounts[0]?.id,
          name: "Checking Account",
          currency: "USD",
          isArchived: false,
        },
        {
          id: mockAccounts[1]?.id,
          name: "Savings Account",
          currency: "EUR",
          isArchived: true,
        },
      ],
      success: true,
    });
  });

  it("returns empty array when user has no accounts", async () => {
    mockAccountService.findMany.mockResolvedValue(Result.succeed([]));

    const accountsTool = createGetAccountsTool(mockAccountService);
    const result = await accountsTool.invoke(
      { scope: "ALL" },
      { context: { userId } },
    );

    expect(result).toEqual({ data: [], success: true });
  });

  it("fails when scope is invalid", async () => {
    // Arrange
    const accountsTool = createGetAccountsTool(mockAccountService);
    const toolCall = {
      id: "tool-call-1",
      name: "get_accounts",
      args: { scope: "INVALID" },
      type: "tool_call" as const,
    };

    // Act & Assert
    await expect(
      accountsTool.invoke(toolCall, { context: { userId } }),
    ).rejects.toThrow(ToolInputParsingException);
    expect(mockAccountService.findMany).not.toHaveBeenCalled();
  });

  it("fails when service returns failure", async () => {
    // Arrange
    // Returns failure
    mockAccountService.findMany.mockResolvedValue(
      Result.fail("Something went wrong"),
    );
    const accountsTool = createGetAccountsTool(mockAccountService);

    // Act
    const result = await accountsTool.invoke(
      { scope: "ALL" },
      { context: { userId } },
    );

    // Assert
    expect(result).toEqual({ error: "Something went wrong", success: false });
  });
});
