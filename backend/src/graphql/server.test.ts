import { ApolloServer } from "@apollo/server";
import { describe, expect, it } from "vitest";
import { createMockLogger } from "../test-utils/providers/logger-mocks";
import { createApolloServer } from "./server";

describe("createApolloServer", () => {
  // Happy path

  it("returns ApolloServer instance", () => {
    // Act & Assert
    expect(createApolloServer(createMockLogger())).toBeInstanceOf(ApolloServer);
  });
});
