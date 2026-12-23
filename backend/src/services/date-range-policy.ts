import { Result } from "effect";
import { Temporal } from "temporal-polyfill";
import { MAX_DATE_RANGE_DAYS } from "../ports/services/date-range-policy";
import { DateString } from "../types/date-string";

export function validateDateRange(
  startDate: DateString,
  endDate: DateString,
): Result.Result<void, string> {
  if (startDate > endDate) {
    return Result.fail("startDate must not be after endDate");
  }

  const startPlainDate = Temporal.PlainDate.from(startDate);
  const endPlainDate = Temporal.PlainDate.from(endDate);
  const daysBetween = startPlainDate.until(endPlainDate).days;

  if (daysBetween > MAX_DATE_RANGE_DAYS) {
    return Result.fail(
      `Date range must not exceed ${MAX_DATE_RANGE_DAYS} days`,
    );
  }

  return Result.void;
}
