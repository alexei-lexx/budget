import { Result } from "effect";
import { GraphQLError } from "graphql";
import {
  MutationCreateTransactionArgs,
  MutationDeleteTransactionArgs,
  MutationUpdateTransactionArgs,
  QueryTransactionDescriptionSuggestionsArgs,
  QueryTransactionPatternsArgs,
  QueryTransactionsArgs,
} from "../../__generated__/resolvers-types";
import {
  NonTransferTransactionType,
  Transaction as TransactionModel,
  TransactionType,
} from "../../models/transaction";

import { toDateString, toDateStringOrUndefined } from "../../types/date-string";
import { BadRequestGraphQLError } from "../bad-request-graphql-error";
import { GraphQLContext } from "../context";
import type {
  TransactionEmbeddedAccount,
  TransactionEmbeddedCategory,
} from "../embedded-types";
import { getAuthenticatedUser } from "./shared";

function parseNonTransferType(
  type: TransactionType,
): NonTransferTransactionType {
  if (type !== "INCOME" && type !== "EXPENSE" && type !== "REFUND") {
    throw new GraphQLError(
      `Transaction type must be ${TransactionType.INCOME}, ${TransactionType.EXPENSE}, or ${TransactionType.REFUND}`,
    );
  }
  return type;
}

export const transactionResolvers = {
  Query: {
    transactions: async (
      _parent: unknown,
      args: QueryTransactionsArgs,
      context: GraphQLContext,
    ) => {
      const { filters, pagination } = args;
      const user = await getAuthenticatedUser(context);

      const result = await context.transactionService.getTransactionsByUser(
        user.id,
        (pagination ?? undefined) && {
          ...pagination,
          first: pagination?.first ?? undefined,
          after: pagination?.after ?? undefined,
        },
        (filters ?? undefined) && {
          ...filters,
          accountIds: filters?.accountIds ?? undefined,
          categoryIds: filters?.categoryIds ?? undefined,
          dateAfter: toDateStringOrUndefined(filters?.dateAfter),
          dateBefore: toDateStringOrUndefined(filters?.dateBefore),
          includeUncategorized: filters?.includeUncategorized || undefined,
          types: filters?.types ?? undefined,
        },
      );

      return Result.getOrThrowWith(
        result,
        (error) => new BadRequestGraphQLError(error),
      );
    },
    transactionPatterns: async (
      _parent: unknown,
      args: QueryTransactionPatternsArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);

      const result = await context.transactionService.getTransactionPatterns(
        user.id,
        args.type,
        user.transactionPatternsLimit,
      );

      return Result.getOrThrowWith(
        result,
        (error) => new BadRequestGraphQLError(error),
      );
    },
    transactionDescriptionSuggestions: async (
      _parent: unknown,
      args: QueryTransactionDescriptionSuggestionsArgs,
      context: GraphQLContext,
    ) => {
      const { searchText } = args;

      // Basic validation
      if (!searchText) {
        throw new GraphQLError("Search text is required");
      }

      const user = await getAuthenticatedUser(context);

      const result = await context.transactionService.getDescriptionSuggestions(
        user.id,
        searchText,
      );

      return Result.getOrThrowWith(
        result,
        (error) => new BadRequestGraphQLError(error),
      );
    },
  },
  Mutation: {
    createTransaction: async (
      _parent: unknown,
      args: MutationCreateTransactionArgs,
      context: GraphQLContext,
    ) => {
      const { type, ...rest } = args.input;
      const user = await getAuthenticatedUser(context);

      const result = await context.transactionService.createTransaction(
        {
          ...rest,
          categoryId: rest.categoryId ?? undefined,
          date: toDateString(rest.date),
          description: rest.description ?? undefined,
          type: parseNonTransferType(type),
        },
        user.id,
      );

      return Result.getOrThrowWith(
        result,
        (error) => new BadRequestGraphQLError(error),
      );
    },
    updateTransaction: async (
      _parent: unknown,
      args: MutationUpdateTransactionArgs,
      context: GraphQLContext,
    ) => {
      const { id, type, ...rest } = args.input;
      const user = await getAuthenticatedUser(context);

      const result = await context.transactionService.updateTransaction(
        id,
        user.id,
        {
          // categoryId and description pass null through intentionally:
          // null means "clear this field"; undefined means "leave unchanged"
          ...rest,
          accountId: rest.accountId ?? undefined,
          amount: rest.amount ?? undefined,
          date: toDateStringOrUndefined(rest.date),
          type:
            type !== undefined && type !== null
              ? parseNonTransferType(type)
              : undefined,
        },
      );

      return Result.getOrThrowWith(
        result,
        (error) => new BadRequestGraphQLError(error),
      );
    },
    deleteTransaction: async (
      _parent: unknown,
      args: MutationDeleteTransactionArgs,
      context: GraphQLContext,
    ) => {
      const { id } = args;

      // Validate input
      if (!id) {
        throw new GraphQLError("Transaction ID is required");
      }

      const user = await getAuthenticatedUser(context);
      const result = await context.transactionService.deleteTransaction(
        id,
        user.id,
      );

      return Result.getOrThrowWith(
        result,
        (error) => new BadRequestGraphQLError(error),
      );
    },
  },
  /**
   * Field resolvers for Transaction type
   * Implements embedding of account and category data via DataLoaders
   */
  Transaction: {
    /**
     * Resolver for account field (non-nullable)
     * Always returns account data or stub account if missing
     */
    account: async (
      parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ): Promise<TransactionEmbeddedAccount> => {
      const transaction = parent as TransactionModel;
      const account = await context.accountLoader.load(transaction.accountId);
      return account;
    },

    /**
     * Resolver for category field (nullable)
     * Returns undefined if categoryId is null (uncategorized transaction)
     * Returns stub category if categoryId is set but entity not found
     */
    category: async (
      parent: unknown,
      _args: unknown,
      context: GraphQLContext,
    ): Promise<TransactionEmbeddedCategory | undefined> => {
      const transaction = parent as TransactionModel;

      // If no category assigned, return undefined
      if (!transaction.categoryId) {
        return undefined;
      }

      // Load category via DataLoader
      const category = await context.categoryLoader.load(
        transaction.categoryId,
      );

      return category;
    },
  },
};
