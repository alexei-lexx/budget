import { GraphQLError } from "graphql";
import {
  NonTransferTransactionType,
  Transaction as TransactionModel,
  TransactionType,
} from "../../models/transaction";
import { TransactionFilterServiceInput } from "../../ports/services/transaction-service";

import { toDateString, toDateStringOrUndefined } from "../../types/date-string";
import { toId, toIdOrUndefined } from "../../types/id";
import {
  MutationCreateTransactionArgs,
  MutationDeleteTransactionArgs,
  MutationUpdateTransactionArgs,
  QueryTransactionDescriptionSuggestionsArgs,
  QueryTransactionPatternsArgs,
  QueryTransactionsArgs,
} from "../__generated__/resolvers-types";
import { GraphQLContext } from "../context";
import type {
  TransactionEmbeddedAccount,
  TransactionEmbeddedCategory,
} from "../embedded-types";
import { getAuthenticatedUser, getOrThrowBadRequest } from "./shared";
import { TransactionConnectionParent } from "./transaction-connection-parent";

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

      const serviceFilters: TransactionFilterServiceInput | undefined =
        (filters ?? undefined) && {
          ...filters,
          accountIds: filters?.accountIds?.map(toId),
          categoryIds: filters?.categoryIds?.map(toId),
          dateAfter: toDateStringOrUndefined(filters?.dateAfter),
          dateBefore: toDateStringOrUndefined(filters?.dateBefore),
          includeUncategorized: filters?.includeUncategorized || undefined,
          types: filters?.types ?? undefined,
        };

      const result = await context.transactionService.findManyPaginated({
        userId: user.id,
        pagination: (pagination ?? undefined) && {
          ...pagination,
          first: pagination?.first ?? undefined,
          after: pagination?.after ?? undefined,
        },
        filters: serviceFilters,
      });

      const connection = getOrThrowBadRequest(result);

      // The totalCount field resolver needs the filters of this query.
      const parent: TransactionConnectionParent = {
        ...connection,
        filters: serviceFilters,
      };

      return parent;
    },
    transactionPatterns: async (
      _parent: unknown,
      args: QueryTransactionPatternsArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);

      const result = await context.transactionService.computePatterns({
        userId: user.id,
        type: args.type,
        limit: user.transactionPatternsLimit,
      });

      return getOrThrowBadRequest(result);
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

      const result = await context.transactionService.searchDescriptions({
        userId: user.id,
        searchText,
      });

      return getOrThrowBadRequest(result);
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

      const result = await context.transactionService.create(
        {
          ...rest,
          accountId: toId(rest.accountId),
          categoryId: toIdOrUndefined(rest.categoryId),
          date: toDateString(rest.date),
          description: rest.description ?? undefined,
          type: parseNonTransferType(type),
        },
        user.id,
      );

      return getOrThrowBadRequest(result);
    },
    updateTransaction: async (
      _parent: unknown,
      args: MutationUpdateTransactionArgs,
      context: GraphQLContext,
    ) => {
      const { id, type, ...rest } = args.input;
      const user = await getAuthenticatedUser(context);

      const result = await context.transactionService.update({
        id: toId(id),
        userId: user.id,
        input: {
          // categoryId and description pass null through intentionally:
          // null means "clear this field"; undefined means "leave unchanged"
          ...rest,
          accountId: toIdOrUndefined(rest.accountId),
          categoryId:
            rest.categoryId === null ? null : toIdOrUndefined(rest.categoryId),
          amount: rest.amount ?? undefined,
          date: toDateStringOrUndefined(rest.date),
          type:
            type !== undefined && type !== null
              ? parseNonTransferType(type)
              : undefined,
        },
      });

      return getOrThrowBadRequest(result);
    },
    deleteTransaction: async (
      _parent: unknown,
      args: MutationDeleteTransactionArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.transactionService.delete({
        id: toId(args.id),
        userId: user.id,
      });

      return getOrThrowBadRequest(result);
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

  /**
   * Field resolvers for TransactionConnection type
   */
  TransactionConnection: {
    /**
     * Resolver for totalCount field
     * Runs the count only when a query selects this field.
     */
    totalCount: async (
      parent: TransactionConnectionParent,
      _args: unknown,
      context: GraphQLContext,
    ): Promise<number> => {
      const user = await getAuthenticatedUser(context);

      const result = await context.transactionService.count(
        user.id,
        parent.filters,
      );

      return getOrThrowBadRequest(result);
    },
  },
};
