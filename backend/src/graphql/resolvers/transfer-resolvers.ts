import { toDateString, toDateStringOrUndefined } from "../../types/date-string";
import { toId, toIdOrUndefined } from "../../types/id";
import {
  MutationCreateTransferArgs,
  MutationDeleteTransferArgs,
  MutationUpdateTransferArgs,
  QueryTransferArgs,
} from "../__generated__/resolvers-types";

import { GraphQLContext } from "../context";
import { getAuthenticatedUser, getOrThrowBadRequest } from "./shared";

export const transferResolvers = {
  Query: {
    transfer: async (
      _parent: unknown,
      args: QueryTransferArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.transferService.getById({
        transferId: toId(args.id),
        userId: user.id,
      });

      const transferResult = getOrThrowBadRequest(result);

      return {
        id: transferResult.transferId,
        outboundTransaction: transferResult.outboundTransaction,
        inboundTransaction: transferResult.inboundTransaction,
      };
    },
  },
  Mutation: {
    createTransfer: async (
      _parent: unknown,
      args: MutationCreateTransferArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);

      const result = await context.transferService.create(
        {
          ...args.input,
          date: toDateString(args.input.date),
          fromAccountId: toId(args.input.fromAccountId),
          toAccountId: toId(args.input.toAccountId),
        },
        user.id,
      );

      const transferResult = getOrThrowBadRequest(result);

      return {
        id: transferResult.transferId,
        outboundTransaction: transferResult.outboundTransaction,
        inboundTransaction: transferResult.inboundTransaction,
      };
    },
    updateTransfer: async (
      _parent: unknown,
      args: MutationUpdateTransferArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const { id, ...updateData } = args.input;

      const result = await context.transferService.update({
        transferId: toId(id),
        userId: user.id,
        input: {
          ...updateData,
          amount: updateData.amount ?? undefined,
          date: toDateStringOrUndefined(updateData.date),
          fromAccountId: toIdOrUndefined(updateData.fromAccountId),
          toAccountId: toIdOrUndefined(updateData.toAccountId),
        },
      });

      const transferResult = getOrThrowBadRequest(result);

      return {
        id: transferResult.transferId,
        outboundTransaction: transferResult.outboundTransaction,
        inboundTransaction: transferResult.inboundTransaction,
      };
    },
    deleteTransfer: async (
      _parent: unknown,
      args: MutationDeleteTransferArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.transferService.delete({
        transferId: toId(args.id),
        userId: user.id,
      });

      getOrThrowBadRequest(result);

      return true;
    },
  },
};
