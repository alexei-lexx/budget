# Design

## Context

See proposal.md - Why.

- `get_categories` calls `CategoryService.findMany`, then `TransactionRepository.findManyByUserId` for the last 90 days
- The tool groups transaction descriptions by category, with these rules:
  - Skip transactions without a category or a description
  - Skip transactions in categories that are not in the result
  - Remove duplicate descriptions
  - Keep at most 10 descriptions for each category
- The tool skips the transaction read when there are no categories
- The tool gets `today` from the agent context
- `CategoryServiceImpl` already gets `TransactionRepository` through its constructor
- Only `get_categories` uses `transactionRepository` in the LangChain code
  - The agents and the subagent tool only pass it on

## Goals / Non-Goals

**Goals:**

- The tool output does not change
- No code in `src/langchain` imports a repository port

**Non-Goals:**

- Change the keyword rules or limits
- Change the repository

## Decisions

### Add a new method `findManyWithKeywords`

Add `findManyWithKeywords` to `CategoryService`.
`findMany` does not change.

Alternative: add a `withKeywords` option to `findMany`.
Rejected, because the return type would depend on the option.
GraphQL and MCP callers of `findMany` do not need keywords.

Alternative: add a transaction query on `TransactionService` and join the results in the tool.
Rejected, because the tool would keep part of the logic and would need 2 services.

### Signature

```ts
export interface CategoryWithKeywords {
  category: Category;
  keywords: string[];
}

findManyWithKeywords(params: {
  userId: Id;
  scope: EntityScope;
  today: DateString;
  lookbackDays?: number;
  maxKeywordsPerCategory?: number;
}): Promise<Result.Result<CategoryWithKeywords[], string>>;
```

- The method has 3 or more arguments, so it uses keyword arguments, as `docs/code-style.md` requires
- `CategoryWithKeywords` is in the service port, next to `CategoryService`
- `CategoryWithKeywords` wraps the entity, because `Category` is a class with private data and getters
  - An intersection type `Category & { keywords: string[] }` needs a change to the entity instance, and entities are immutable

### The caller passes `today`

The service does not read the clock.
The tool passes `today` from the agent context.
`ExpenseTrendService` also gets `today` from the caller.

### Limits are optional arguments with defaults

- Constants in `services/category-service.ts`: lookback 90 days, 10 keywords for each category
- `lookbackDays` and `maxKeywordsPerCategory` default to these constants
- Only tests pass them, with small values
- A comment on the port parameters says so, to prevent future questions
- `TransactionService.searchDescriptions` uses the same pattern for `sampleSize`
- Remove the constants `CATEGORY_HISTORY_LOOKBACK_DAYS` and `CATEGORY_HISTORY_MAX_KEYWORDS_PER_CATEGORY` from the tool

Alternative: constructor options on `CategoryServiceImpl`.
Rejected, because it adds a third constructor argument and does not follow the existing pattern.

### Implementation

- Call `findMany` with `{ scope }`, return its failure as is
- Return an empty array when there are no categories, without a transaction read
- Read transactions with `findManyByUserId(userId, { dateAfter: today - lookbackDays, dateBefore: today })`
- Group the descriptions with the same rules as the tool

### Tool

- Call `findManyWithKeywords({ userId, scope, today })`
- Map each item to `{ ...toCategoryDto(item.category), keywords: item.keywords }`
- Keep the tool name, description, and schema

## Risks / Trade-offs

- [Callers can pass the limits] → The tool does not pass them; code review keeps it that way
- [The category service has a method that only AI agents use] → The MCP tool can use it later
