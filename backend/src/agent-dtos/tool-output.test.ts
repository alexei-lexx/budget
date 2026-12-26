import { Result } from "effect";
import { describe, expect, it } from "vitest";
import { z } from "zod";
import { toToolOutput, toolOutputSchema } from "./tool-output";

describe("toToolOutput", () => {
  // Happy path

  it("converts success to data", () => {
    // Act
    const output = toToolOutput(Result.succeed({ id: "1" }));

    // Assert
    expect(output).toEqual({ data: { id: "1" }, success: true });
  });

  it("converts failure to error", () => {
    // Act
    const output = toToolOutput(Result.fail("Something went wrong"));

    // Assert
    expect(output).toEqual({ error: "Something went wrong", success: false });
  });
});

describe("toolOutputSchema", () => {
  const schema = toolOutputSchema(z.object({ id: z.string() }));

  // Happy path

  it("accepts output of success", () => {
    // Arrange
    const output = toToolOutput(Result.succeed({ id: "1" }));

    // Act & Assert
    expect(schema.parse(output)).toEqual(output);
  });

  it("accepts output of failure", () => {
    // Arrange
    const output = toToolOutput(Result.fail("Something went wrong"));

    // Act & Assert
    expect(schema.parse(output)).toEqual(output);
  });

  // Validation failures

  it("fails when data does not match data schema", () => {
    // Arrange
    const output = toToolOutput(Result.succeed({ id: 1 }));

    // Act
    const result = schema.safeParse(output);

    // Assert
    expect(result.success).toBe(false);
  });

  it("fails when error is not string", () => {
    // Arrange
    const output = toToolOutput(Result.fail({ code: 1 }));

    // Act
    const result = schema.safeParse(output);

    // Assert
    expect(result.success).toBe(false);
  });
});
