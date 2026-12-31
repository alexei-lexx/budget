# Code Style

Apply these rules to all code.
This includes generated code and code written manually.

## TypeScript: Type Safety

- Avoid non-null assertions (`!`) unless necessary
  - Allowed for an array index (or similar) that other code proves to be in bounds, because TypeScript can't track that proof
  - Document the reason
- Avoid type assertions (`as any`) unless necessary
  - Document the reason when used
- Avoid type checks (`typeof`, non-null checks, non-undefined checks) that the declared type makes unnecessary

## TypeScript: Enum-Like Values

- Enum-like values MUST use `as const` string-union types, not TypeScript `enum`
- Members MUST use UPPER_CASE
- Members MUST be in alphabetical order or in a meaningful order (for example, a workflow sequence)

## Naming

- Use descriptive names for variables, methods, parameters, and types
- Avoid single-character names, except loop indices `i`, `j`, `k`
- Avoid abbreviations that hide meaning (for example, use `user`, not `usr`, and `transaction`, not `tx`)
- Keep names short, but put clarity first

## Functions and Methods

- Prefer function declarations over function expressions assigned to variables
- For functions and methods with 1–2 arguments, use positional or keyword arguments
  - Prefer keyword arguments when arguments have the same type
- For functions and methods with 3 or more arguments, use keyword arguments (object destructuring)
- For functions and methods with an optional argument that is not last, use keyword arguments

## Finder Method Naming

Finder method names MUST show cardinality and error behavior.

**Prefixes**:

- `findOne` searches for one instance by criteria
  - Returns `null` if nothing matches
- `findMany` searches for instances by criteria
  - Returns an array or an array-like object (empty if nothing matches)
- `get` looks up one instance by an identifier, such as an ID, email, or token
  - Fails explicitly if not found (throws an error or returns a failure result)
  - Use when absence is a program error

## Method Ordering

Methods in a class MUST follow a consistent order.

**Rules** (in priority order; earlier rules override later ones):

1. All public methods MUST come before all private methods
2. Reads MUST come before writes (CRUD classes only)
   - Reads, in order: find one, find many, other reads (aggregations, calculations)
   - Writes, in order: create one, create many, update one, update many, archive one, archive many, delete one, delete many
3. A caller MUST come above the methods it calls (Stepdown Rule)

**Test files**: `describe` blocks MUST follow the method order of the source class.

## Comments

- Break lines at punctuation or logical boundaries, not mid-phrase
  - For example, keep an adjective on the same line as its noun
- Prefer short sentences over long compound ones
- Comment lines MUST NOT exceed the project's line-length limit
- Start each comment with a capital letter, unless it starts with code
- End each sentence with a period
- Do not end a heading comment with a period, for example `// Helpers` or `// Constants`
- Write `TODO:` in uppercase, and start the text after it with a capital letter
