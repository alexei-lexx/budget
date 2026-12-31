import { v5 as uuidv5 } from "uuid";
import {
  resolveAccountRepository,
  resolveCategoryRepository,
  resolveTransactionRepository,
} from "../../dependencies/repositories";
import { AccountData } from "../../models/account";
import { CategoryData } from "../../models/category";
import { TransactionData } from "../../models/transaction";
import { fakeAccount } from "../../test-utils/models/account-fakes";
import { fakeCategory } from "../../test-utils/models/category-fakes";
import { fakeTransaction } from "../../test-utils/models/transaction-fakes";
import { Id, toId } from "../../types/id";

interface SeedData {
  accounts: Partial<AccountData>[];
  categories?: Partial<CategoryData>[];
  transactions?: Partial<TransactionData>[];
}

// Generates stable UUID from readable name, e.g. testId("groceries").
// Schemas require UUID, and stable IDs keep Phoenix dataset examples stable.
// UUID v5 hashes name + fixed UUID below, so same name always gives same UUID.
// Do not change fixed UUID: all IDs and dataset examples will change.
export function testId(name: string): Id {
  return toId(uuidv5(name, "fc0c6d23-9478-4607-a85c-2b32b5b6d8c8"));
}

// Creates accounts, categories and transactions for given user.
export async function seedDatabase(
  { accounts, categories = [], transactions = [] }: SeedData,
  userId: Id,
) {
  const accountRepository = resolveAccountRepository();
  const categoryRepository = resolveCategoryRepository();
  const transactionRepository = resolveTransactionRepository();

  for (const accountData of accounts) {
    await accountRepository.create(fakeAccount({ ...accountData, userId }));
  }

  for (const categoryData of categories) {
    await categoryRepository.create(fakeCategory({ ...categoryData, userId }));
  }

  for (const transactionData of transactions) {
    await transactionRepository.create(
      fakeTransaction({ ...transactionData, userId }),
    );
  }
}
