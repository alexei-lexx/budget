import { describe, expect, it } from "vitest";
import { avgTool, calculateTool, sumTool } from "./math";

describe("sumTool", () => {
  // Happy path

  it("has correct name", () => {
    // Act & Assert
    expect(sumTool.name).toBe("sum");
  });

  it("sums array of numbers", async () => {
    // Act
    const result = await sumTool.invoke({ numbers: [1, 2, 3, 4, 5] });

    // Assert
    expect(result).toEqual({ data: 15, success: true });
  });

  it("returns 0 for empty array", async () => {
    // Act
    const result = await sumTool.invoke({ numbers: [] });

    // Assert
    expect(result).toEqual({ data: 0, success: true });
  });

  it("handles decimal numbers", async () => {
    // Act
    const result = await sumTool.invoke({ numbers: [10.5, 20.3, 15.0] });

    // Assert
    expect(result).toEqual({ data: 45.8, success: true });
  });

  it("sums decimal numbers without floating-point error", async () => {
    // Act
    const result = await sumTool.invoke({ numbers: [0.1, 0.2] });

    // Assert
    expect(result).toEqual({ data: 0.3, success: true });
  });
});

describe("avgTool", () => {
  // Happy path

  it("has correct name", () => {
    // Act & Assert
    expect(avgTool.name).toBe("avg");
  });

  it("calculates average of array of numbers", async () => {
    // Act
    const result = await avgTool.invoke({ numbers: [10, 20, 30] });

    // Assert
    expect(result).toEqual({ data: 20, success: true });
  });

  it("averages decimal numbers without floating-point error", async () => {
    // Act
    const result = await avgTool.invoke({ numbers: [0.1, 0.2] });

    // Assert
    expect(result).toEqual({ data: 0.15, success: true });
  });

  // Validation failures

  it("returns failure for empty array", async () => {
    // Act
    const result = await avgTool.invoke({ numbers: [] });

    // Assert
    expect(result).toEqual({
      error: "Cannot calculate average of an empty array",
      success: false,
    });
  });
});

describe("calculateTool", () => {
  // Happy path

  it("has correct name", () => {
    // Act & Assert
    expect(calculateTool.name).toBe("calculate");
  });

  it("evaluates mathematical expression", async () => {
    // Act
    const result = await calculateTool.invoke({
      expression: "(45.8 / 200) * 100",
    });

    // Assert
    expect(result).toEqual({ data: 22.9, success: true });
  });

  // Validation failures

  it("returns failure for non-numeric results", async () => {
    // Act
    const result = await calculateTool.invoke({ expression: "sqrt(-1)" });

    // Assert
    expect(result).toEqual({
      error: "Invalid calculation result: i",
      success: false,
    });
  });

  it("fails when result is infinite", async () => {
    // Act
    const result = await calculateTool.invoke({ expression: "1/0" });

    // Assert
    expect(result).toEqual({
      error: "Invalid calculation result: Infinity",
      success: false,
    });
  });

  it("fails when result is NaN", async () => {
    // Act
    const result = await calculateTool.invoke({ expression: "0/0" });

    // Assert
    expect(result).toEqual({
      error: "Invalid calculation result: NaN",
      success: false,
    });
  });

  it("fails for invalid expression", async () => {
    // Act
    const result = await calculateTool.invoke({ expression: "x + 1" });

    // Assert
    expect(result).toEqual({ error: "Undefined symbol x", success: false });
  });
});
