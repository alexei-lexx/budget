import { describe, it, expect, afterEach, beforeEach, vi } from "vitest";
import { formatMonthYear, formatShortDate, getTodayDateString } from "./date";

describe("formatMonthYear", () => {
  // Happy path

  it("formats in en-US locale", () => {
    const result = formatMonthYear(2024, 3, "en-US");

    expect(result).toBe("March 2024");
  });

  it("formats in de-DE locale", () => {
    const result = formatMonthYear(2024, 3, "de-DE");

    expect(result).toBe("März 2024");
  });
});

describe("formatShortDate", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2000, 0, 2));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  // Happy path

  it("omits year for date in current year in en-US locale", () => {
    expect(formatShortDate(new Date(2000, 2, 5), "en-US")).toBe("Mar 5");
  });

  it("includes year for date in earlier year in en-US locale", () => {
    expect(formatShortDate(new Date(1999, 2, 5), "en-US")).toBe("Mar 5, 1999");
  });

  it("omits year for date in current year in de-DE locale", () => {
    expect(formatShortDate(new Date(2000, 2, 5), "de-DE")).toBe("5. März");
  });

  it("includes year for date in earlier year in de-DE locale", () => {
    expect(formatShortDate(new Date(1999, 2, 5), "de-DE")).toBe("5. März 1999");
  });
});

describe("getTodayDateString", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  // Happy path

  it("returns local date just after midnight", () => {
    // Arrange
    // Local midnight falls on previous day in every timezone ahead of UTC
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2000, 2, 5, 0, 30));

    // Act & Assert
    expect(getTodayDateString()).toBe("2000-03-05");
  });

  it("returns local date just before midnight", () => {
    // Arrange
    // Local evening falls on next day in every timezone behind UTC
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2000, 2, 5, 23, 30));

    // Act & Assert
    expect(getTodayDateString()).toBe("2000-03-05");
  });
});
