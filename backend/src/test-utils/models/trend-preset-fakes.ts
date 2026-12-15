import { faker } from "@faker-js/faker";
import {
  CreateTrendPresetInput,
  LOOKBACK_MAX,
  LOOKBACK_MIN,
  TrendPreset,
  TrendPresetData,
} from "../../models/trend-preset";
import { toDateTimeString } from "../../types/date-time-string";
import { generateId } from "../../types/id";

export const fakeTrendPreset = (
  overrides: Partial<TrendPresetData> = {},
): TrendPreset => {
  return TrendPreset.fromPersistence({
    id: generateId(),
    userId: generateId(),
    periodUnit: faker.helpers.arrayElement(["MONTH", "WEEK"]),
    lookback: faker.number.int({ min: LOOKBACK_MIN, max: LOOKBACK_MAX }),
    currency: faker.helpers.arrayElement(["EUR", "USD"]),
    categoryIds: [],
    includeUncategorized: faker.helpers.arrayElement([true, undefined]),
    createdAt: toDateTimeString(new Date().toISOString()),
    ...overrides,
  });
};

export const fakeCreateTrendPresetInput = (
  overrides: Partial<CreateTrendPresetInput> = {},
): CreateTrendPresetInput => {
  return {
    userId: generateId(),
    periodUnit: faker.helpers.arrayElement(["MONTH", "WEEK"]),
    lookback: faker.number.int({ min: LOOKBACK_MIN, max: LOOKBACK_MAX }),
    currency: faker.helpers.arrayElement(["EUR", "USD"]),
    categoryIds: [],
    includeUncategorized: faker.helpers.arrayElement([true, undefined]),
    ...overrides,
  };
};
