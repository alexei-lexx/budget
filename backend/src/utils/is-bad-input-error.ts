import { InvalidDateStringError } from "../types/date-string";
import { InvalidDateTimeStringError } from "../types/date-time-string";
import { InvalidIdError } from "../types/id";

type BadInputError =
  InvalidDateStringError | InvalidDateTimeStringError | InvalidIdError;

// Bad input: a value that does not parse to an ID, a date, or a date-time.
// When an adapter parses caller input,
// the message is safe to show to the caller.
export function isBadInputError(error: unknown): error is BadInputError {
  return (
    error instanceof InvalidDateStringError ||
    error instanceof InvalidDateTimeStringError ||
    error instanceof InvalidIdError
  );
}
