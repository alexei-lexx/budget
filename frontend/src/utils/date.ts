/**
 * Date formatting utilities
 */

/**
 * Format month and year for display (e.g., "January 2024")
 */
export function formatMonthYear(year: number, month: number, locale: string): string {
  const date = new Date(year, month - 1, 1);
  return date.toLocaleDateString(locale, { month: "long", year: "numeric" });
}

/**
 * Format a date with short month and day (e.g., "Mar 5").
 * Adds the year only when it is not the current year (e.g., "Mar 5, 2023").
 */
export function formatShortDate(date: Date, locale: string): string {
  const options: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
  };

  if (date.getFullYear() !== new Date().getFullYear()) {
    options.year = "numeric";
  }

  return date.toLocaleDateString(locale, options);
}

/**
 * Get today's date in YYYY-MM-DD format (local timezone)
 */
export function getTodayDateString(): string {
  return formatDateAsYYYYMMDD(new Date());
}

/**
 *
 * Format a Date object as YYYY-MM-DD string (local timezone)
 */
export function formatDateAsYYYYMMDD(date: Date): string {
  const year = date.getFullYear();
  const month = (date.getMonth() + 1).toString().padStart(2, "0");
  const day = date.getDate().toString().padStart(2, "0");
  return `${year}-${month}-${day}`;
}
