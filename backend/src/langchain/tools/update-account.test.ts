import { faker } from "@faker-js/faker";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { toAccountDto } from "../../agent-dtos/account-dto";
import { AccountService } from "../../services/account-service";
import { fakeAccount } from "../../test-utils/models/account-fakes";
import { createMockAccountService } from "../../test-utils/services/account-service-mocks";
import { UpdateAccountInput, createUpdateAccountTool } from "./update-account";

describe("createUpdateAccountTool", () => {
  let mockAccountService: Mocked<AccountService>;
  const userId = faker.string.uuid();

  beforeEach(() => {
    mockAccountService = createMockAccountService();
  });

  it("returns tool with correct name", () => {
    // Act
    const updateTool = createUpdateAccountTool({
      accountService: mockAccountService,
    });

    // Assert
    expect(updateTool.name).toBe("update_account");
  });

  // Happy path

  it("updates the account name and returns the account", async () => {
    // Arrange
    const accountId = faker.string.uuid();
    const updated = fakeAccount({ id: accountId, name: "Renamed" });

    // Service returns the updated account
    mockAccountService.updateAccount.mockResolvedValue(Result.succeed(updated));

    const updateTool = createUpdateAccountTool({
      accountService: mockAccountService,
    });

    const input: UpdateAccountInput = {
      id: accountId,
      name: "Renamed",
    };

    // Act
    const result = await updateTool.invoke(input, { context: { userId } });

    // Assert
    expect(result).toEqual(Result.succeed(toAccountDto(updated)));

    expect(mockAccountService.updateAccount).toHaveBeenCalledWith(
      accountId,
      userId,
      { name: "Renamed" },
    );
  });

  it("updates the account currency", async () => {
    // Arrange
    const accountId = faker.string.uuid();
    const updated = fakeAccount({ id: accountId, currency: "EUR" });

    // Service returns the updated account
    mockAccountService.updateAccount.mockResolvedValue(Result.succeed(updated));

    const updateTool = createUpdateAccountTool({
      accountService: mockAccountService,
    });

    const input: UpdateAccountInput = {
      id: accountId,
      currency: "EUR",
    };

    // Act
    await updateTool.invoke(input, { context: { userId } });

    // Assert
    expect(mockAccountService.updateAccount).toHaveBeenCalledWith(
      accountId,
      userId,
      { currency: "EUR" },
    );
  });

  it("updates both name and currency", async () => {
    // Arrange
    const accountId = faker.string.uuid();
    const updated = fakeAccount({
      id: accountId,
      name: "Renamed",
      currency: "EUR",
    });

    // Service returns the updated account
    mockAccountService.updateAccount.mockResolvedValue(Result.succeed(updated));

    const updateTool = createUpdateAccountTool({
      accountService: mockAccountService,
    });

    const input: UpdateAccountInput = {
      id: accountId,
      name: "Renamed",
      currency: "EUR",
    };

    // Act
    await updateTool.invoke(input, { context: { userId } });

    // Assert
    expect(mockAccountService.updateAccount).toHaveBeenCalledWith(
      accountId,
      userId,
      { name: "Renamed", currency: "EUR" },
    );
  });

  // Validation failures

  it("throws when userId in context is not a valid UUID", async () => {
    // Arrange
    const updateTool = createUpdateAccountTool({
      accountService: mockAccountService,
    });

    const input: UpdateAccountInput = {
      id: faker.string.uuid(),
      name: "Renamed",
    };

    // Act & Assert
    await expect(
      updateTool.invoke(input, { context: { userId: "not-a-uuid" } }),
    ).rejects.toThrow();

    expect(mockAccountService.updateAccount).not.toHaveBeenCalled();
  });

  it("rejects input shapes containing initialBalance", async () => {
    // Arrange
    const updateTool = createUpdateAccountTool({
      accountService: mockAccountService,
    });

    const input = {
      id: faker.string.uuid(),
      initialBalance: 1000,
    };

    // Act & Assert
    await expect(
      updateTool.invoke(input, { context: { userId } }),
    ).rejects.toThrow();

    expect(mockAccountService.updateAccount).not.toHaveBeenCalled();
  });

  // Dependency failures

  it("fails with service error unchanged", async () => {
    // Arrange
    // Service fails with domain error
    mockAccountService.updateAccount.mockResolvedValue(
      Result.fail(
        "Cannot change currency for account that has existing transactions. Please create a new account with the desired currency instead.",
      ),
    );

    const updateTool = createUpdateAccountTool({
      accountService: mockAccountService,
    });

    const input: UpdateAccountInput = {
      id: faker.string.uuid(),
      currency: "EUR",
    };

    // Act
    const result = await updateTool.invoke(input, { context: { userId } });

    // Assert
    expect(result).toEqual(
      Result.fail(
        "Cannot change currency for account that has existing transactions. Please create a new account with the desired currency instead.",
      ),
    );
  });
});
