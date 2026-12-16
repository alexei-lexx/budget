import { faker } from "@faker-js/faker";
import {
  Category,
  CategoryData,
  CreateCategoryInput,
} from "../../models/category";
import { toDateTimeString } from "../../types/date-time-string";
import { generateId } from "../../types/id";

export const fakeCategory = (
  overrides: Partial<CategoryData> = {},
): Category => {
  const now = toDateTimeString(new Date().toISOString());
  return Category.fromPersistence({
    id: generateId(),
    userId: generateId(),
    name: faker.commerce.department(),
    type: "EXPENSE",
    excludeFromReports: false,
    isArchived: false,
    version: faker.number.int({ min: 1, max: 100 }),
    createdAt: now,
    updatedAt: now,
    ...overrides,
  });
};

export const fakeCreateCategoryInput = (
  overrides: Partial<CreateCategoryInput> = {},
): CreateCategoryInput => {
  return {
    userId: generateId(),
    name: `${faker.commerce.department()}-${faker.string.uuid()}`, // Ensure uniqueness
    type: "EXPENSE",
    excludeFromReports: false,
    ...overrides,
  };
};
