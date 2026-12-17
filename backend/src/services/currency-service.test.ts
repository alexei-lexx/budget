import { Result } from "effect";
import { type Mocked, beforeEach, describe, expect, it } from "vitest";
import { AccountRepository } from "../ports/repositories/account-repository";
import { fakeAccount } from "../test-utils/models/account-fakes";
import { createMockAccountRepository } from "../test-utils/repositories/account-repository-mocks";
import { SUPPORTED_CURRENCIES } from "../types/currency";
import { Id, generateId } from "../types/id";
import { CurrencyServiceImpl } from "./currency-service";

describe("CurrencyService", () => {
  let mockAccountRepository: Mocked<AccountRepository>;
  let service: CurrencyServiceImpl;
  let userId: Id;

  beforeEach(() => {
    mockAccountRepository = createMockAccountRepository();
    service = new CurrencyServiceImpl(mockAccountRepository);
    userId = generateId();
  });

  describe("computeSupportedCurrencies", () => {
    // Happy path

    it("returns full alphabetical list when user has no accounts", async () => {
      // Arrange

      // User has no accounts
      mockAccountRepository.findManyByUserId.mockResolvedValue([]);

      // Act
      const result = await service.computeSupportedCurrencies({ userId });

      // Assert
      expect(result).toEqual(Result.succeed([...SUPPORTED_CURRENCIES]));
      expect(mockAccountRepository.findManyByUserId).toHaveBeenCalledWith(
        userId,
      );
    });

    it("places deduplicated user currencies at head sorted alphabetically, followed by remaining currencies", async () => {
      // Arrange

      // User has accounts in USD, CHF, and USD again
      mockAccountRepository.findManyByUserId.mockResolvedValue([
        fakeAccount({ currency: "USD" }),
        fakeAccount({ currency: "CHF" }),
        fakeAccount({ currency: "USD" }),
      ]);

      // Act
      const result = await service.computeSupportedCurrencies({ userId });

      // Assert
      expect(Result.isSuccess(result)).toBe(true);
      const currencies = Result.getOrThrow(result);

      expect(currencies.slice(0, 2)).toEqual(["CHF", "USD"]);

      const tail = currencies.slice(2);
      expect(tail).not.toContain("USD");
      expect(tail).not.toContain("CHF");
      expect(tail).toEqual([...tail].sort());

      expect(currencies).toHaveLength(SUPPORTED_CURRENCIES.length);

      expect(mockAccountRepository.findManyByUserId).toHaveBeenCalledWith(
        userId,
      );
    });

    // Dependency failures

    it("propagates error when repository rejects", async () => {
      // Arrange

      // Repository fails to load accounts
      mockAccountRepository.findManyByUserId.mockRejectedValue(
        new Error("db down"),
      );

      // Act & Assert
      await expect(
        service.computeSupportedCurrencies({ userId }),
      ).rejects.toThrow("db down");
    });
  });
});
