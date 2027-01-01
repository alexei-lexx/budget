import { isDeepStrictEqual } from "node:util";

// Mastra refuses to save undefined in a dataset,
// so the dataset contains this marker.
//
// The case in the code keeps undefined.
const UNDEFINED_MARKER = { $undefined: true };

// Replaces each undefined with the marker, also in nested objects and arrays.
export function replaceUndefined(value: unknown): unknown {
  return value === undefined
    ? UNDEFINED_MARKER
    : mapChildren(value, replaceUndefined);
}

// Replaces each marker with undefined, also in nested objects and arrays.
export function restoreUndefined(value: unknown): unknown {
  return isDeepStrictEqual(value, UNDEFINED_MARKER)
    ? undefined
    : mapChildren(value, restoreUndefined);
}

function mapChildren(value: unknown, mapChild: (child: unknown) => unknown) {
  if (Array.isArray(value)) {
    return value.map((child) => mapChild(child));
  }

  if (typeof value === "object" && value !== null) {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, mapChild(child)]),
    );
  }

  return value;
}
