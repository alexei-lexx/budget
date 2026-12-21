import { Result } from "effect";
import { Temporal } from "temporal-polyfill";
import { describe, expect, it } from "vitest";
import { MAX_DATE_RANGE_DAYS } from "../ports/services/date-range-policy";
import { toDateString } from "../types/date-string";
import { validateDateRange } from "./date-range-policy";

describe("validateDateRange", () => {
  // Happy path

  it("succeeds when start date equals end date", () => {
    expect(
      validateDateRange(toDateString("2000-01-01"), toDateString("2000-01-01")),
    ).toEqual(Result.void);
  });

  it("succeeds when start date is before end date", () => {
    expect(
      validateDateRange(toDateString("2000-01-01"), toDateString("2000-01-02")),
    ).toEqual(Result.void);
  });

  it("succeeds when range equals max period", () => {
    // Arrange
    const startDate = toDateString("2000-01-01");
    const endDate = toDateString(
      Temporal.PlainDate.from(startDate)
        .add({ days: MAX_DATE_RANGE_DAYS })
        .toString(),
    );

    // Act & Assert
    expect(validateDateRange(startDate, endDate)).toEqual(Result.void);
  });

  // Validation failures

  it("fails when start date is after end date", () => {
    expect(
      validateDateRange(toDateString("2000-01-02"), toDateString("2000-01-01")),
    ).toEqual(Result.fail("startDate must not be after endDate"));
  });

  it("fails when range exceeds max period", () => {
    // Arrange
    const startDate = toDateString("2000-01-01");
    const endDate = toDateString(
      Temporal.PlainDate.from(startDate)
        .add({ days: MAX_DATE_RANGE_DAYS + 1 })
        .toString(),
    );

    // Act & Assert
    expect(validateDateRange(startDate, endDate)).toEqual(
      Result.fail(`Date range must not exceed ${MAX_DATE_RANGE_DAYS} days`),
    );
  });
});
