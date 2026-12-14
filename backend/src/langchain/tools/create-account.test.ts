import { faker } from "@faker-js/faker";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { toAccountDto } from "../../agent-dtos/account-dto";
import { AccountService } from "../../services/account-service";
import { fakeAccount } from "../../test-utils/models/account-fakes";
import { createMockAccountService } from "../../test-utils/services/account-service-mocks";
import { CreateAccountInput, createCreateAccountTool } from "./create-account";

describe("createCreateAccountTool", () => {
  let mockAccountService: Mocked<AccountService>;
  const userId = faker.string.uuid();

  beforeEach(() => {
    mockAccountService = createMockAccountService();
  });

  it("returns tool with correct name", () => {
    // Act
    const createTool = createCreateAccountTool({
      accountService: mockAccountService,
    });

    // Assert
    expect(createTool.name).toBe("create_account");
  });

  // Happy path

  it("creates account and defaults initialBalance to 0 when omitted", async () => {
    // Arrange
    const created = fakeAccount({
      name: "Savings",
      currency: "USD",
      initialBalance: 0,
    });

    // Service returns the created account
    mockAccountService.createAccount.mockResolvedValue(Result.succeed(created));

    const createTool = createCreateAccountTool({
      accountService: mockAccountService,
    });

    const input: CreateAccountInput = {
      name: "Savings",
      currency: "USD",
    };

    // Act
    const result = await createTool.invoke(input, { context: { userId } });

    // Assert
    expect(result).toEqual(
      Result.succeed({
        ...toAccountDto(created),
        initialBalance: 0,
      }),
    );

    expect(mockAccountService.createAccount).toHaveBeenCalledWith({
      userId,
      name: "Savings",
      currency: "USD",
      initialBalance: 0,
    });
  });

  it("passes initialBalance through when provided", async () => {
    // Arrange
    const created = fakeAccount({ initialBalance: 500 });

    // Service returns the created account
    mockAccountService.createAccount.mockResolvedValue(Result.succeed(created));

    const createTool = createCreateAccountTool({
      accountService: mockAccountService,
    });

    const input: CreateAccountInput = {
      name: "Checking",
      currency: "EUR",
      initialBalance: 500,
    };

    // Act
    await createTool.invoke(input, { context: { userId } });

    // Assert
    expect(mockAccountService.createAccount).toHaveBeenCalledWith(
      expect.objectContaining({
        initialBalance: 500,
      }),
    );
  });

  // Validation failures

  it("throws when userId in context is not valid UUID", async () => {
    // Arrange
    const createTool = createCreateAccountTool({
      accountService: mockAccountService,
    });

    const input: CreateAccountInput = {
      name: "Savings",
      currency: "USD",
    };

    // Act & Assert
    await expect(
      createTool.invoke(input, { context: { userId: "not-a-uuid" } }),
    ).rejects.toThrow();

    expect(mockAccountService.createAccount).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails with service error unchanged", async () => {
    // Arrange
    // Account name already exists
    mockAccountService.createAccount.mockResolvedValue(
      Result.fail('Account "Savings" already exists'),
    );

    const createTool = createCreateAccountTool({
      accountService: mockAccountService,
    });

    const input: CreateAccountInput = {
      name: "Savings",
      currency: "USD",
    };

    // Act
    const result = await createTool.invoke(input, { context: { userId } });

    // Assert
    expect(result).toEqual(Result.fail('Account "Savings" already exists'));
  });
});
