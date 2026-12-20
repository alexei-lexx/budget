import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { fakeTransaction } from "../../test-utils/models/transaction-fakes";
import { fakeUser } from "../../test-utils/models/user-fakes";
import { createMockTransactionService } from "../../test-utils/services/transaction-service-mocks";
import { createMockUserService } from "../../test-utils/services/user-service-mocks";
import { toDateString } from "../../types/date-string";
import { generateId } from "../../types/id";
import { GraphQLContext } from "../context";
import { transactionResolvers } from "./transaction-resolvers";

describe("transactionResolvers", () => {
  describe("transactions", () => {
    // Happy path

    it("returns connection with filters for field resolvers", async () => {
      // Arrange
      const user = fakeUser();
      const accountId = generateId();
      const userService = createMockUserService();
      const transactionService = createMockTransactionService();
      const context = {
        auth: { isAuthenticated: true, user: { email: user.email } },
        userService,
        transactionService,
      } as unknown as GraphQLContext;
      const connection = {
        edges: [],
        pageInfo: { hasNextPage: false, hasPreviousPage: false },
      };
      const serviceFilters = {
        accountIds: [accountId],
        dateAfter: toDateString("2024-01-10"),
        dateBefore: toDateString("2024-01-20"),
      };

      // Finds authenticated user
      userService.getByEmail.mockResolvedValue(Result.succeed(user));

      // Returns page of transactions
      transactionService.findManyPaginated.mockResolvedValue(
        Result.succeed(connection),
      );

      // Act
      const result = await transactionResolvers.Query.transactions(
        undefined,
        {
          filters: {
            accountIds: [accountId],
            dateAfter: "2024-01-10",
            dateBefore: "2024-01-20",
          },
        },
        context,
      );

      // Assert
      expect(result).toEqual({ ...connection, filters: serviceFilters });

      expect(transactionService.findManyPaginated).toHaveBeenCalledWith({
        userId: user.id,
        pagination: undefined,
        filters: serviceFilters,
      });
    });
  });

  describe("updateTransaction", () => {
    // Happy path

    it("passes null categoryId to service to clear category", async () => {
      // Arrange
      const user = fakeUser();
      const transaction = fakeTransaction({ userId: user.id });
      const userService = createMockUserService();
      const transactionService = createMockTransactionService();
      const context = {
        auth: { isAuthenticated: true, user: { email: user.email } },
        userService,
        transactionService,
      } as unknown as GraphQLContext;

      // Finds authenticated user
      userService.getByEmail.mockResolvedValue(Result.succeed(user));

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

  describe("totalCount", () => {
    // Happy path

    it("counts transactions that match parent filters", async () => {
      // Arrange
      const user = fakeUser();
      const userService = createMockUserService();
      const transactionService = createMockTransactionService();
      const context = {
        auth: { isAuthenticated: true, user: { email: user.email } },
        userService,
        transactionService,
      } as unknown as GraphQLContext;
      const filters = {
        accountIds: [generateId()],
        dateAfter: toDateString("2024-01-10"),
      };
      const parent = {
        edges: [],
        pageInfo: { hasNextPage: false, hasPreviousPage: false },
        filters,
      };

      // Finds authenticated user
      userService.getByEmail.mockResolvedValue(Result.succeed(user));

      // Returns number of matching transactions
      transactionService.count.mockResolvedValue(Result.succeed(42));

      // Act
      const result =
        await transactionResolvers.TransactionConnection.totalCount(
          parent,
          {},
          context,
        );

      // Assert
      expect(result).toBe(42);

      expect(transactionService.count).toHaveBeenCalledWith(user.id, filters);
    });
  });
});
