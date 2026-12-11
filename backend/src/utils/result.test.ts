import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { unwrapResultOrThrowAs } from "./result";

class CustomError extends Error {}

describe("unwrapResultOrThrowAs", () => {
  // Happy path

  it("returns success value", () => {
    expect(unwrapResultOrThrowAs(Result.succeed(42), Error)).toBe(42);
  });

  // Validation failures

  it("fails when result is failure", () => {
    // Act
    const act = () =>
      unwrapResultOrThrowAs(Result.fail("Something went wrong"), CustomError);

    // Assert
    expect(act).toThrow(CustomError);
    expect(act).toThrow("Something went wrong");
  });
});
