import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { BadRequestGraphQLError } from "../bad-request-graphql-error";
import { getOrThrowBadRequest } from "./shared";

describe("getOrThrowBadRequest", () => {
  // Happy path

  it("returns success value", () => {
    expect(getOrThrowBadRequest(Result.succeed("value"))).toBe("value");
  });

  // Validation failures

  it("fails with BadRequestGraphQLError carrying failure message", () => {
    // Act
    const act = () => getOrThrowBadRequest(Result.fail("Account not found"));

    // Assert
    expect(act).toThrow(BadRequestGraphQLError);
    expect(act).toThrow("Account not found");
  });
});
