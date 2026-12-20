import { describe, expect, it } from "vitest";
import { fakeExpense } from "../test-utils/models/transaction-fakes";
import { fakeTransactionConnection } from "../test-utils/services/transaction-service-fakes";
import { toDateString } from "../types/date-string";
import { toId } from "../types/id";
import { toTransactionConnectionDto } from "./transaction-connection-dto";
import { toTransactionDto } from "./transaction-dto";

describe("toTransactionConnectionDto", () => {
  // Happy path

  it("maps transactions and pageInfo", () => {
    // Arrange
    const transaction = fakeExpense({
      accountId: toId("account-1"),
      categoryId: toId("category-1"),
      amount: 42,
      currency: "USD",
      date: toDateString("2026-01-15"),
      description: "Coffee",
    });
    const connection = fakeTransactionConnection({
      transactions: [transaction],
      pageInfo: {
        hasNextPage: true,
        hasPreviousPage: true,
        startCursor: "cursor-1",
        endCursor: "cursor-2",
      },
    });

    // Act
    const dto = toTransactionConnectionDto(connection);

    // Assert
    expect(dto).toEqual({
      transactions: [toTransactionDto(transaction)],
      pageInfo: { hasNextPage: true, endCursor: "cursor-2" },
    });
  });

  it("omits endCursor on empty page", () => {
    // Act
    const dto = toTransactionConnectionDto(fakeTransactionConnection());

    // Assert
    expect(dto).toEqual({
      transactions: [],
      pageInfo: { hasNextPage: false },
    });
  });
});
