import { describe, expect, it } from "vitest";
import { avgTool, calculateTool, sumTool } from "./math";

describe("sumTool", () => {
  // Happy path

  it("has correct name", () => {
    expect(sumTool.id).toBe("sum");
  });

  it("sums array of numbers", async () => {
    // Act
    const output = await sumTool.execute?.({ numbers: [1, 2, 3, 4, 5] }, {});

    // Assert
    expect(output).toEqual({ data: 15, success: true });
  });

  it("returns 0 for empty array", async () => {
    // Act
    const output = await sumTool.execute?.({ numbers: [] }, {});

    // Assert
    expect(output).toEqual({ data: 0, success: true });
  });

  it("handles decimal numbers", async () => {
    // Act
    const output = await sumTool.execute?.({ numbers: [10.5, 20.3, 15.0] }, {});

    // Assert
    expect(output).toEqual({ data: 45.8, success: true });
  });

  it("sums decimal numbers without floating-point error", async () => {
    // Act
    const output = await sumTool.execute?.({ numbers: [0.1, 0.2] }, {});

    // Assert
    expect(output).toEqual({ data: 0.3, success: true });
  });
});

describe("avgTool", () => {
  // Happy path

  it("has correct name", () => {
    expect(avgTool.id).toBe("avg");
  });

  it("calculates average of array of numbers", async () => {
    // Act
    const output = await avgTool.execute?.({ numbers: [10, 20, 30] }, {});

    // Assert
    expect(output).toEqual({ data: 20, success: true });
  });

  it("averages decimal numbers without floating-point error", async () => {
    // Act
    const output = await avgTool.execute?.({ numbers: [0.1, 0.2] }, {});

    // Assert
    expect(output).toEqual({ data: 0.15, success: true });
  });

  // Validation failures

  it("fails when array is empty", async () => {
    // Act
    const output = await avgTool.execute?.({ numbers: [] }, {});

    // Assert
    expect(output).toEqual({
      error: "Cannot calculate average of an empty array",
      success: false,
    });
  });
});

describe("calculateTool", () => {
  // Happy path

  it("has correct name", () => {
    expect(calculateTool.id).toBe("calculate");
  });

  it("evaluates mathematical expression", async () => {
    // Act
    const output = await calculateTool.execute?.(
      { expression: "(45.8 / 200) * 100" },
      {},
    );

    // Assert
    expect(output).toEqual({ data: 22.9, success: true });
  });

  // Validation failures

  it("fails when result is not number", async () => {
    // Act
    const output = await calculateTool.execute?.(
      { expression: "sqrt(-1)" },
      {},
    );

    // Assert
    expect(output).toEqual({
      error: "Invalid calculation result: i",
      success: false,
    });
  });

  it("fails when result is infinite", async () => {
    // Act
    const output = await calculateTool.execute?.({ expression: "1/0" }, {});

    // Assert
    expect(output).toEqual({
      error: "Invalid calculation result: Infinity",
      success: false,
    });
  });

  it("fails when result is NaN", async () => {
    // Act
    const output = await calculateTool.execute?.({ expression: "0/0" }, {});

    // Assert
    expect(output).toEqual({
      error: "Invalid calculation result: NaN",
      success: false,
    });
  });

  it("fails when expression is invalid", async () => {
    // Act
    const output = await calculateTool.execute?.({ expression: "x + 1" }, {});

    // Assert
    expect(output).toEqual({ error: "Undefined symbol x", success: false });
  });
});
