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
      path: ["someField"],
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
      { message: "Unexpected error", path: ["someField"] },
      new InvalidIdError(),
      createMockLogger(),
    );

    // Assert
    expect(result).toEqual({
      message: "ID must not be empty",
      path: ["someField"],
      extensions: { code: "BAD_USER_INPUT" },
    });
  });

  it("returns INTERNAL_SERVER_ERROR for ModelError", () => {
    // Arrange
    const logger = createMockLogger();
    const error = new ModelError("Something went wrong");

    // Act
    const result = formatGraphQLError(
      { message: "Unexpected error", path: ["someField"] },
      error,
      logger,
    );

    // Assert
    expect(result).toEqual({
      message: "Internal server error",
      path: ["someField"],
      extensions: { code: "INTERNAL_SERVER_ERROR" },
    });
    expect(logger.error).toHaveBeenCalledWith(
      "GraphQL error at someField:",
      error,
    );
  });

  it("returns INTERNAL_SERVER_ERROR for internal error", () => {
    // Arrange
    const logger = createMockLogger();
    const error = new Error("Database connection lost");

    // Act
    const result = formatGraphQLError(
      { message: "Database connection lost", path: ["someField"] },
      error,
      logger,
    );

    // Assert
    expect(result).toEqual({
      message: "Internal server error",
      path: ["someField"],
      extensions: { code: "INTERNAL_SERVER_ERROR" },
    });
    expect(logger.error).toHaveBeenCalledWith(
      "GraphQL error at someField:",
      error,
    );
  });
});
