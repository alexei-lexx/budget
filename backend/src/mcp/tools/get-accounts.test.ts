import { faker } from "@faker-js/faker";
import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { AccountService } from "../../services/account-service";
import { fakeAccount } from "../../utils/test-utils/models/account-fakes";
import { createMockAccountService } from "../../utils/test-utils/services/account-service-mocks";
import { getAccounts } from "./get-accounts";
import { GUIDES } from "./guides";

describe("getAccounts", () => {
  let mockAccountService: Mocked<AccountService>;
  const userId = faker.string.uuid();
  let deps: { accountService: Mocked<AccountService>; userId: string };

  const validGuideToken = GUIDES.basics.token;

  beforeEach(() => {
    mockAccountService = createMockAccountService();
    deps = { accountService: mockAccountService, userId };
  });

  // Happy path

  it("scopes lookup to given userId and scope", async () => {
    // Arrange
    mockAccountService.getAccountsByUser.mockResolvedValue(Result.succeed([]));

    // Act
    await getAccounts({ scope: "ALL", guideTokens: [validGuideToken] }, deps);

    // Assert
    expect(mockAccountService.getAccountsByUser).toHaveBeenCalledWith(
      userId,
      "ALL",
    );
  });

  it("returns account details", async () => {
    // Arrange
    const account = fakeAccount({
      name: "Checking Account",
      currency: "USD",
      isArchived: false,
    });
    mockAccountService.getAccountsByUser.mockResolvedValue(
      Result.succeed([account]),
    );

    // Act
    const result = await getAccounts(
      { scope: "ALL", guideTokens: [validGuideToken] },
      deps,
    );

    // Assert
    expect(result).toEqual(
      Result.succeed([
        {
          id: account.id,
          name: "Checking Account",
          currency: "USD",
          isArchived: false,
        },
      ]),
    );
  });

  // Validation failures

  it("rejects without valid basics guide token and does not call service", async () => {
    // Act
    const result = await getAccounts({ scope: "ALL", guideTokens: [] }, deps);

    // Assert
    expect(result).toEqual(
      Result.fail(
        "Missing or invalid guide token for: basics. Reload the guide(s) and retry",
      ),
    );
    expect(mockAccountService.getAccountsByUser).not.toHaveBeenCalled();
  });

  it("does not disclose valid guide token in rejection message", async () => {
    // Act
    const result = await getAccounts({ scope: "ALL", guideTokens: [] }, deps);

    // Assert
    expect(result).toEqual(
      Result.fail(expect.not.stringContaining(validGuideToken)),
    );
  });

  // Dependency failures

  it("propagates error when service throws", async () => {
    // Arrange
    const errorMessage = faker.lorem.sentence();
    mockAccountService.getAccountsByUser.mockRejectedValue(
      new Error(errorMessage),
    );

    // Act
    const promise = getAccounts(
      { scope: "ALL", guideTokens: [validGuideToken] },
      deps,
    );

    // Assert
    await expect(promise).rejects.toThrow(errorMessage);
  });
});
