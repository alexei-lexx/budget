import { randomUUID } from "node:crypto";

/**
 * Error thrown when a string is not a valid ID
 */
export class InvalidIdError extends Error {
  constructor() {
    super("ID must not be empty");
    this.name = "InvalidIdError";
  }
}

/**
 * Branded string type representing a non-empty ID.
 * Use `isId` to narrow or `toId` to construct validated values.
 */
export type Id = string & { readonly __brand: unique symbol };

/**
 * Type guard: returns true if the value is a non-empty string.
 */
export function isId(value: string): value is Id {
  return value.length > 0;
}

/**
 * Constructs an Id, throwing if the value is empty.
 */
export function toId(value: string): Id {
  if (!isId(value)) {
    throw new InvalidIdError();
  }
  return value;
}

export function toIdOrUndefined(
  value: string | null | undefined,
): Id | undefined {
  if (value == null) {
    return undefined;
  }

  return toId(value);
}

/**
 * Creates a new random ID.
 */
export function generateId(): Id {
  return toId(randomUUID());
}
