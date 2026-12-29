import { RequestContext } from "@mastra/core/request-context";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { toAccountDto } from "../../agent-dtos/account-dto";
import { AccountService } from "../../ports/services/account-service";
import { fakeAccount } from "../../test-utils/models/account-fakes";
import { createMockAccountService } from "../../test-utils/services/account-service-mocks";
import { Id, generateId } from "../../types/id";
import { CreateAccountInput, createCreateAccountTool } from "./create-account";

describe("createCreateAccountTool", () => {
  const userId = generateId();
  const requestContext = new RequestContext<{ userId: Id }>([
    ["userId", userId],
  ]);
  const requiredInput: CreateAccountInput = {
    name: "Savings",
    currency: "USD",
  };

  let mockAccountService: Mocked<AccountService>;
  let tool: ReturnType<typeof createCreateAccountTool>;

  beforeEach(() => {
    mockAccountService = createMockAccountService();
    tool = createCreateAccountTool({ accountService: mockAccountService });
  });

  // Happy path

  it("returns tool with correct name", () => {
    expect(tool.id).toBe("create_account");
  });

  it("creates account with zero initial balance by default", async () => {
    // Arrange
    const created = fakeAccount({ initialBalance: 0 });
    // Creates account.
    mockAccountService.create.mockResolvedValue(Result.succeed(created));

    // Act
    const output = await tool.execute?.(requiredInput, { requestContext });

    // Assert
    expect(output).toEqual({
      data: {
        ...toAccountDto(created),
        initialBalance: created.initialBalance,
      },
      success: true,
    });

    expect(mockAccountService.create).toHaveBeenCalledExactlyOnceWith({
      userId,
      name: "Savings",
      currency: "USD",
      initialBalance: 0,
    });
  });

  it("creates account with given initial balance", async () => {
    // Arrange
    const created = fakeAccount({ initialBalance: 500 });
    // Creates account.
    mockAccountService.create.mockResolvedValue(Result.succeed(created));

    // Act
    const output = await tool.execute?.(
      { ...requiredInput, initialBalance: 500 },
      { requestContext },
    );

    // Assert
    expect(output).toEqual({
      data: {
        ...toAccountDto(created),
        initialBalance: created.initialBalance,
      },
      success: true,
    });

    expect(mockAccountService.create).toHaveBeenCalledExactlyOnceWith({
      userId,
      name: "Savings",
      currency: "USD",
      initialBalance: 500,
    });
  });

  // Validation failures

  it("fails when user ID is not valid UUID", async () => {
    // Arrange
    const invalidContext = new RequestContext<{ userId: Id }>();
    // Accepts invalid user ID, unlike typed set().
    invalidContext.setRaw("userId", "not-a-uuid");

    // Act
    const output = await tool.execute?.(requiredInput, {
      requestContext: invalidContext,
    });

    // Assert
    expect(output).toMatchObject({
      error: true,
      validationErrors: { fields: { userId: { errors: ["Invalid UUID"] } } },
    });

    expect(mockAccountService.create).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails when service returns failure", async () => {
    // Arrange
    // Returns failure.
    mockAccountService.create.mockResolvedValue(
      Result.fail("Something went wrong"),
    );

    // Act
    const output = await tool.execute?.(requiredInput, { requestContext });

    // Assert
    expect(output).toEqual({ error: "Something went wrong", success: false });
  });
});
