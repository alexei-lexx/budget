import { Result } from "effect";

/**
 * Returns the success value of a result.
 * Throws an instance of ErrorClass with the failure message on failure.
 */
export function unwrapResultOrThrowAs<T>(
  result: Result.Result<T, string>,
  ErrorClass: new (message: string) => Error,
): T {
  return Result.getOrThrowWith(result, (error) => new ErrorClass(error));
}
