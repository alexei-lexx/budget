import { faker } from "@faker-js/faker";
import { CreateUserInput, User, UserData } from "../../models/user";
import { toDateTimeString } from "../../types/date-time-string";
import { generateId } from "../../types/id";

export const fakeUser = (overrides: Partial<UserData> = {}): User => {
  const now = toDateTimeString(new Date().toISOString());
  return User.fromPersistence({
    id: generateId(),
    email: faker.internet.email().toLowerCase(),
    mcpToken: faker.string.uuid(),
    createdAt: now,
    updatedAt: now,
    ...overrides,
  });
};

export const fakeCreateUserInput = (
  overrides: Partial<CreateUserInput> = {},
): CreateUserInput => {
  return {
    email: faker.internet.email().toLowerCase(),
    ...overrides,
  };
};
