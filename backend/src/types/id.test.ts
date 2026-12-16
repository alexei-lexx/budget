import { describe, expect, it } from "vitest";
import { InvalidIdError, generateId, isId, toId, toIdOrUndefined } from "./id";

describe("isId", () => {
  // Happy path

  it("returns true for non-empty string", () => {
    expect(isId("account-1")).toBe(true);
  });

  it("returns false for empty string", () => {
    expect(isId("")).toBe(false);
  });
});

describe("toId", () => {
  // Happy path

  it("returns value unchanged", () => {
    expect(toId("account-1")).toBe("account-1");
  });

  // Validation failures

  it("fails when value is empty", () => {
    // Act & Assert
    expect(() => toId("")).toThrow(InvalidIdError);
    expect(() => toId("")).toThrow("ID must not be empty");
  });
});

describe("toIdOrUndefined", () => {
  // Happy path

  it("returns undefined for null", () => {
    expect(toIdOrUndefined(null)).toBeUndefined();
  });

  it("returns undefined for undefined", () => {
    expect(toIdOrUndefined(undefined)).toBeUndefined();
  });

  it("returns value unchanged for non-empty string", () => {
    expect(toIdOrUndefined("account-1")).toBe("account-1");
  });

  // Validation failures

  it("fails when value is empty", () => {
    // Act & Assert
    expect(() => toIdOrUndefined("")).toThrow(InvalidIdError);
    expect(() => toIdOrUndefined("")).toThrow("ID must not be empty");
  });
});

describe("generateId", () => {
  // Happy path

  it("returns non-empty ID", () => {
    expect(generateId()).not.toBe("");
  });

  it("returns different ID on each call", () => {
    expect(generateId()).not.toBe(generateId());
  });
});
