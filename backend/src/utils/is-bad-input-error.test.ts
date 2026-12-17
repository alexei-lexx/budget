import { describe, expect, it } from "vitest";
import { ModelError } from "../models/model-error";
import { InvalidDateStringError } from "../types/date-string";
import { InvalidDateTimeStringError } from "../types/date-time-string";
import { InvalidIdError } from "../types/id";
import { isBadInputError } from "./is-bad-input-error";

describe("isBadInputError", () => {
  // Happy path

  it("returns true for InvalidIdError", () => {
    expect(isBadInputError(new InvalidIdError())).toBe(true);
  });

  it("returns true for InvalidDateStringError", () => {
    expect(isBadInputError(new InvalidDateStringError("x"))).toBe(true);
  });

  it("returns true for InvalidDateTimeStringError", () => {
    expect(isBadInputError(new InvalidDateTimeStringError("x"))).toBe(true);
  });

  it("returns false for ModelError", () => {
    expect(isBadInputError(new ModelError("Something went wrong"))).toBe(false);
  });

  it("returns false for plain Error", () => {
    expect(isBadInputError(new Error("Something went wrong"))).toBe(false);
  });
});
