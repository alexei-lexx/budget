import { ApolloServer } from "@apollo/server";
import { GraphQLError } from "graphql";
import { describe, expect, it } from "vitest";
import { ModelError } from "../models/model-error";
import { createMockLogger } from "../test-utils/providers/logger-mocks";
import { InvalidIdError } from "../types/id";
import { createApolloServer, formatGraphQLError } from "./server";

describe("createApolloServer", () => {
  // Happy path

  it("returns ApolloServer instance", () => {
    // Act & Assert
    expect(createApolloServer(createMockLogger())).toBeInstanceOf(ApolloServer);
  });
});

describe("formatGraphQLError", () => {
  // Happy path

  it("returns formatted error unchanged for GraphQLError", () => {
    // Arrange
    const formattedError = {
      message: "Unauthorized",
      path: ["accounts"],
      extensions: { code: "UNAUTHENTICATED" },
    };

    // Act
    const result = formatGraphQLError(
      formattedError,
      new GraphQLError("Unauthorized"),
      createMockLogger(),
    );

    // Assert
    expect(result).toBe(formattedError);
  });

  it("returns BAD_USER_INPUT for InvalidIdError", () => {
    // Act
    const result = formatGraphQLError(
      { message: "Unexpected error", path: ["deleteAccount"] },
      new InvalidIdError(),
      createMockLogger(),
    );

    // Assert
    expect(result).toEqual({
      message: "ID must not be empty",
      path: ["deleteAccount"],
      extensions: { code: "BAD_USER_INPUT" },
    });
  });

  it("returns INTERNAL_SERVER_ERROR for ModelError", () => {
    // Arrange
    const logger = createMockLogger();
    const error = new ModelError("Ledger lookup did not return account");

    // Act
    const result = formatGraphQLError(
      { message: "Unexpected error", path: ["createTransaction"] },
      error,
      logger,
    );

    // Assert
    expect(result).toEqual({
      message: "Internal server error",
      path: ["createTransaction"],
      extensions: { code: "INTERNAL_SERVER_ERROR" },
    });
    expect(logger.error).toHaveBeenCalledWith(
      "GraphQL error at createTransaction:",
      error,
    );
  });

  it("returns INTERNAL_SERVER_ERROR for internal error", () => {
    // Arrange
    const logger = createMockLogger();
    const error = new Error("Database connection lost");

    // Act
    const result = formatGraphQLError(
      { message: "Database connection lost", path: ["accounts"] },
      error,
      logger,
    );

    // Assert
    expect(result).toEqual({
      message: "Internal server error",
      path: ["accounts"],
      extensions: { code: "INTERNAL_SERVER_ERROR" },
    });
    expect(logger.error).toHaveBeenCalledWith(
      "GraphQL error at accounts:",
      error,
    );
  });
});
