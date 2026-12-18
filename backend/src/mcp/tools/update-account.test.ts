import { faker } from "@faker-js/faker";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { AccountService } from "../../ports/services/account-service";
import { fakeAccount } from "../../test-utils/models/account-fakes";
import { createMockAccountService } from "../../test-utils/services/account-service-mocks";
import { Id, generateId } from "../../types/id";
import { GUIDES } from "./guides";
import { updateAccount } from "./update-account";

describe("updateAccount", () => {
  let mockAccountService: Mocked<AccountService>;
  const userId = generateId();
  let deps: { accountService: Mocked<AccountService>; userId: Id };

  const validGuideToken = GUIDES.basics.token;

  beforeEach(() => {
    mockAccountService = createMockAccountService();
    deps = { accountService: mockAccountService, userId };
  });

  // Happy path

  it("updates account and returns updated fields", async () => {
    // Arrange
    const updated = fakeAccount({
      name: "Renamed Account",
      currency: "EUR",
      isArchived: false,
    });
    // Persists and returns updated account
    mockAccountService.update.mockResolvedValue(Result.succeed(updated));

    // Act
    const result = await updateAccount(
      {
        id: updated.id,
        name: "Renamed Account",
        currency: "EUR",
        guideTokens: [validGuideToken],
      },
      deps,
    );

    // Assert
    expect(result).toEqual(
      Result.succeed({
        id: updated.id,
        name: "Renamed Account",
        currency: "EUR",
        isArchived: false,
      }),
    );
    expect(mockAccountService.update).toHaveBeenCalledWith({
      id: updated.id,
      userId,
      input: {
        name: "Renamed Account",
        currency: "EUR",
      },
    });
  });

  it("passes only supplied fields to service", async () => {
    // Arrange
    const accountId = generateId();
    // Persists and returns updated account
    mockAccountService.update.mockResolvedValue(Result.succeed(fakeAccount()));

    // Act
    await updateAccount(
      { id: accountId, name: "Renamed Only", guideTokens: [validGuideToken] },
      deps,
    );

    // Assert
    expect(mockAccountService.update).toHaveBeenCalledWith({
      id: accountId,
      userId,
      input: {
        name: "Renamed Only",
      },
    });
  });

  // Validation failures

  it("rejects without valid basics guide token and does not call service", async () => {
    // Act
    const result = await updateAccount(
      { id: generateId(), name: "Renamed Only", guideTokens: [] },
      deps,
    );

    // Assert
    expect(result).toEqual(
      Result.fail(
        "Missing or invalid guide token for: basics. Reload the guide(s) and retry",
      ),
    );
    expect(mockAccountService.update).not.toHaveBeenCalled();
  });

  it("does not disclose valid guide token in rejection message", async () => {
    // Act
    const result = await updateAccount(
      { id: generateId(), name: "Renamed Only", guideTokens: [] },
      deps,
    );

    // Assert
    expect(result).toEqual(
      Result.fail(expect.not.stringContaining(validGuideToken)),
    );
  });

  // Dependency failures

  it("fails with service error unchanged", async () => {
    // Arrange
    // Service fails with domain error
    mockAccountService.update.mockResolvedValue(
      Result.fail("Account not found"),
    );

    // Act
    const result = await updateAccount(
      {
        id: generateId(),
        name: "Renamed Account",
        guideTokens: [validGuideToken],
      },
      deps,
    );

    // Assert
    expect(result).toEqual(Result.fail("Account not found"));
  });

  it("propagates error when service throws", async () => {
    // Arrange
    // Account service rejects
    const errorMessage = faker.lorem.sentence();
    mockAccountService.update.mockRejectedValue(new Error(errorMessage));

    // Act
    const promise = updateAccount(
      {
        id: generateId(),
        name: "Renamed Account",
        guideTokens: [validGuideToken],
      },
      deps,
    );

    // Assert
    await expect(promise).rejects.toThrow(errorMessage);
  });
});
