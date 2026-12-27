import { RequestContext } from "@mastra/core/request-context";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { toAccountDto } from "../../agent-dtos/account-dto";
import { AccountService } from "../../ports/services/account-service";
import { fakeAccount } from "../../test-utils/models/account-fakes";
import { createMockAccountService } from "../../test-utils/services/account-service-mocks";
import { Id, generateId } from "../../types/id";
import { createGetAccountsTool } from "./get-accounts";

describe("createGetAccountsTool", () => {
  const userId = generateId();
  const requestContext = new RequestContext<{ userId: Id }>([
    ["userId", userId],
  ]);

  let mockAccountService: Mocked<AccountService>;
  let tool: ReturnType<typeof createGetAccountsTool>;

  beforeEach(() => {
    mockAccountService = createMockAccountService();
    tool = createGetAccountsTool(mockAccountService);
  });

  // Happy path

  it("returns tool with correct name", () => {
    expect(tool.id).toBe("get_accounts");
  });

  it("passes user ID and scope to service", async () => {
    // Arrange
    // Returns no accounts
    mockAccountService.findMany.mockResolvedValue(Result.succeed([]));

    // Act
    await tool.execute?.({ scope: "ARCHIVED" }, { requestContext });

    // Assert
    expect(mockAccountService.findMany).toHaveBeenCalledExactlyOnceWith(
      userId,
      "ARCHIVED",
    );
  });

  it("returns accounts", async () => {
    // Arrange
    const account = fakeAccount();
    // Returns one account
    mockAccountService.findMany.mockResolvedValue(Result.succeed([account]));

    // Act
    const output = await tool.execute?.({ scope: "ALL" }, { requestContext });

    // Assert
    expect(output).toEqual({
      success: true,
      data: [toAccountDto(account)],
    });
  });

  it("returns active and archived accounts with required fields only", async () => {
    // Arrange
    const activeAccount = fakeAccount({
      name: "Checking Account",
      currency: "USD",
      isArchived: false,
    });
    const archivedAccount = fakeAccount({
      name: "Savings Account",
      currency: "EUR",
      isArchived: true,
    });
    // Returns active and archived accounts.
    mockAccountService.findMany.mockResolvedValue(
      Result.succeed([activeAccount, archivedAccount]),
    );

    // Act
    const output = await tool.execute?.({ scope: "ALL" }, { requestContext });

    // Assert
    expect(output).toEqual({
      success: true,
      data: [
        {
          id: activeAccount.id,
          name: "Checking Account",
          currency: "USD",
          isArchived: false,
        },
        {
          id: archivedAccount.id,
          name: "Savings Account",
          currency: "EUR",
          isArchived: true,
        },
      ],
    });
  });

  it("returns empty array when user has no accounts", async () => {
    // Arrange
    // Returns no accounts.
    mockAccountService.findMany.mockResolvedValue(Result.succeed([]));

    // Act
    const output = await tool.execute?.({ scope: "ALL" }, { requestContext });

    // Assert
    expect(output).toEqual({ success: true, data: [] });
  });

  // Validation failures

  it("fails when user ID is missing", async () => {
    // Act
    const output = await tool.execute?.(
      { scope: "ALL" },
      { requestContext: new RequestContext() },
    );

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: {
        fields: {
          userId: {
            errors: ["Invalid input: expected string, received undefined"],
          },
        },
      },
    });

    expect(mockAccountService.findMany).not.toHaveBeenCalled();
  });

  it("fails when user ID is not valid UUID", async () => {
    // Arrange
    const invalidContext = new RequestContext<{ userId: Id }>();
    // Accepts invalid user ID, unlike typed set()
    invalidContext.setRaw("userId", "not-a-uuid");

    // Act
    const output = await tool.execute?.(
      { scope: "ALL" },
      { requestContext: invalidContext },
    );

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: {
        fields: { userId: { errors: ["Invalid UUID"] } },
      },
    });

    expect(mockAccountService.findMany).not.toHaveBeenCalled();
  });

  it("fails when scope is invalid", async () => {
    // Act
    const output = await tool.execute?.(
      // @ts-expect-error Scope is not one of allowed values.
      { scope: "INVALID" },
      { requestContext },
    );

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: {
        fields: {
          scope: {
            errors: [
              'Invalid option: expected one of "ACTIVE"|"ALL"|"ARCHIVED"',
            ],
          },
        },
      },
    });

    expect(mockAccountService.findMany).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails when service returns failure", async () => {
    // Arrange
    // Returns failure
    mockAccountService.findMany.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    // Act
    const output = await tool.execute?.({ scope: "ALL" }, { requestContext });

    // Assert
    expect(output).toEqual({ success: false, error: "Something went wrong" });
  });
});
