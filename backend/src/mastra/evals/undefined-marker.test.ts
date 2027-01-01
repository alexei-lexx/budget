import { describe, expect, it } from "vitest";
import { replaceUndefined, restoreUndefined } from "./undefined-marker";

// Tests use toStrictEqual, because toEqual ignores keys with undefined.

const marker = { $undefined: true };
const unchangedValues = [
  { value: null },
  { value: false },
  { value: 0 },
  { value: "" },
  { value: [] },
  { value: {} },
];

describe("replaceUndefined", () => {
  // Happy path

  it("replaces undefined with marker", () => {
    expect(replaceUndefined(undefined)).toStrictEqual(marker);
  });

  it("replaces undefined in nested object", () => {
    // Act
    const result = replaceUndefined({
      name: "Bob",
      address: { city: "Paris", street: undefined },
    });

    // Assert
    expect(result).toStrictEqual({
      name: "Bob",
      address: { city: "Paris", street: marker },
    });
  });

  it("replaces undefined in array", () => {
    expect(replaceUndefined(["Paris", undefined])).toStrictEqual([
      "Paris",
      marker,
    ]);
  });

  it("replaces undefined in object inside array", () => {
    // Act
    const result = replaceUndefined([{ city: "Paris", street: undefined }]);

    // Assert
    expect(result).toStrictEqual([{ city: "Paris", street: marker }]);
  });

  it.each(unchangedValues)("keeps %j", ({ value }) => {
    expect(replaceUndefined({ value })).toStrictEqual({ value });
  });
});

describe("restoreUndefined", () => {
  // Happy path

  it("restores undefined from marker", () => {
    expect(restoreUndefined(marker)).toBeUndefined();
  });

  it("restores undefined in nested object", () => {
    // Act
    const result = restoreUndefined({
      name: "Bob",
      address: { city: "Paris", street: marker },
    });

    // Assert
    expect(result).toStrictEqual({
      name: "Bob",
      address: { city: "Paris", street: undefined },
    });
  });

  it("restores undefined in array", () => {
    expect(restoreUndefined(["Paris", marker])).toStrictEqual([
      "Paris",
      undefined,
    ]);
  });

  it("restores undefined in object inside array", () => {
    // Act
    const result = restoreUndefined([{ city: "Paris", street: marker }]);

    // Assert
    expect(result).toStrictEqual([{ city: "Paris", street: undefined }]);
  });

  it.each(unchangedValues)("keeps %j", ({ value }) => {
    expect(restoreUndefined({ value })).toStrictEqual({ value });
  });

  it.each([
    { $undefined: false },
    { $undefined: true, city: "Paris" },
    "$undefined",
  ])("keeps %j that only resembles marker", (value) => {
    expect(restoreUndefined({ value })).toStrictEqual({ value });
  });
});
