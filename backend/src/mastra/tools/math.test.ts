import { describe, expect, it } from "vitest";
import { sumTool } from "./math";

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
