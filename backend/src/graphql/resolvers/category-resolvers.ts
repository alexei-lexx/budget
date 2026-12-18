import { toId } from "../../types/id";
import {
  MutationCreateCategoryArgs,
  MutationDeleteCategoryArgs,
  MutationUpdateCategoryArgs,
  QueryCategoriesArgs,
} from "../__generated__/resolvers-types";
import { GraphQLContext } from "../context";
import { getAuthenticatedUser, getOrThrowBadRequest } from "./shared";

export const categoryResolvers = {
  Query: {
    categories: async (
      _parent: unknown,
      args: QueryCategoriesArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.categoryService.findMany(user.id, {
        scope: "ACTIVE",
        type: args.type ?? undefined,
      });

      return getOrThrowBadRequest(result);
    },
  },
  Mutation: {
    createCategory: async (
      _parent: unknown,
      args: MutationCreateCategoryArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);

      const result = await context.categoryService.create({
        userId: user.id,
        name: args.input.name,
        type: args.input.type,
        excludeFromReports: args.input.excludeFromReports,
      });

      return getOrThrowBadRequest(result);
    },
    updateCategory: async (
      _parent: unknown,
      args: MutationUpdateCategoryArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const { id, ...updateData } = args.input;

      const result = await context.categoryService.update({
        id: toId(id),
        userId: user.id,
        input: {
          ...updateData,
          excludeFromReports: updateData.excludeFromReports ?? undefined,
          name: updateData.name ?? undefined,
          type: updateData.type ?? undefined,
        },
      });

      return getOrThrowBadRequest(result);
    },
    deleteCategory: async (
      _parent: unknown,
      args: MutationDeleteCategoryArgs,
      context: GraphQLContext,
    ) => {
      const user = await getAuthenticatedUser(context);
      const result = await context.categoryService.delete({
        id: toId(args.id),
        userId: user.id,
      });

      return getOrThrowBadRequest(result);
    },
  },
};
