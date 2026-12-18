import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { fakeTransaction } from "../../test-utils/models/transaction-fakes";
import { fakeUser } from "../../test-utils/models/user-fakes";
import { createMockUserRepository } from "../../test-utils/repositories/user-repository-mocks";
import { createMockTransactionService } from "../../test-utils/services/transaction-service-mocks";
import { GraphQLContext } from "../context";
import { transactionResolvers } from "./transaction-resolvers";

describe("transactionResolvers", () => {
  describe("updateTransaction", () => {
    // Happy path

    it("passes null categoryId to service to clear category", async () => {
      // Arrange
      const user = fakeUser();
      const transaction = fakeTransaction({ userId: user.id });
      const userRepository = createMockUserRepository();
      const transactionService = createMockTransactionService();
      const context = {
        auth: { isAuthenticated: true, user: { email: user.email } },
        userRepository,
        transactionService,
      } as unknown as GraphQLContext;

      // Finds authenticated user
      userRepository.findOneByEmail.mockResolvedValue(user);

      // Updates transaction
      transactionService.update.mockResolvedValue(Result.succeed(transaction));

      // Act
      const result = await transactionResolvers.Mutation.updateTransaction(
        undefined,
        { input: { id: transaction.id, categoryId: null } },
        context,
      );

      // Assert
      expect(result).toBe(transaction);

      expect(transactionService.update).toHaveBeenCalledWith({
        id: transaction.id,
        userId: user.id,
        input: expect.objectContaining({ categoryId: null }),
      });
    });
  });
});
