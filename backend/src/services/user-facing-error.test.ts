import { describe, expect, it } from "vitest";
import { ModelError } from "../models/model-error";
import { InvalidDateStringError } from "../types/date-string";
import { InvalidDateTimeStringError } from "../types/date-time-string";
import { InvalidIdError } from "../types/id";
import { isUserFacingError } from "./user-facing-error";

describe("isUserFacingError", () => {
  // Happy path

  it("returns true for InvalidIdError", () => {
    expect(isUserFacingError(new InvalidIdError())).toBe(true);
  });

  it("returns true for InvalidDateStringError", () => {
    expect(isUserFacingError(new InvalidDateStringError("x"))).toBe(true);
  });

  it("returns true for InvalidDateTimeStringError", () => {
    expect(isUserFacingError(new InvalidDateTimeStringError("x"))).toBe(true);
  });

  it("returns true for ModelError", () => {
    expect(isUserFacingError(new ModelError("Invalid"))).toBe(true);
  });

  it("returns false for plain Error", () => {
    expect(isUserFacingError(new Error("Internal"))).toBe(false);
  });
});
