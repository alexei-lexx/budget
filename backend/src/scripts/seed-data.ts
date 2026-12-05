#!/usr/bin/env ts-node

import { DeleteCommand, ScanCommand } from "@aws-sdk/lib-dynamodb";
import { Result } from "effect";
import { Temporal } from "temporal-polyfill";
import {
  resolveAccountRepository,
  resolveCategoryRepository,
  resolveTransactionService,
  resolveUserRepository,
  resolveUserService,
} from "../dependencies";
import { Account } from "../models/account";
import { Category } from "../models/category";
import { toDateString } from "../types/date-string";
import { createDynamoDBDocumentClient } from "../utils/dynamo-client";
import { normalizeAndValidateEmail } from "../utils/email";
import { requireEnv } from "../utils/require-env";

// Initialize DynamoDB client
const dynamoClient = createDynamoDBDocumentClient();

// Initialize repositories
const accountRepository = resolveAccountRepository();
const categoryRepository = resolveCategoryRepository();
const userRepository = resolveUserRepository();

// Initialize services
const transactionService = resolveTransactionService();
const userService = resolveUserService();

/**
 * Truncate all tables to clear existing data
 */
async function truncateTables(): Promise<void> {
  console.log("Clearing existing data...\n");

  const tables = [
    requireEnv("ACCOUNTS_TABLE_NAME"),
    requireEnv("CATEGORIES_TABLE_NAME"),
    requireEnv("TRANSACTIONS_TABLE_NAME"),
  ];

  for (const tableName of tables) {
    if (!tableName) continue;

    try {
      const scanCommand = new ScanCommand({ TableName: tableName });
      const result = await dynamoClient.send(scanCommand);

      if (result.Items && result.Items.length > 0) {
        for (const item of result.Items) {
          // Get primary keys from item based on table structure
          let deleteCommand;
          if (tableName === process.env["USERS_TABLE_NAME"]) {
            deleteCommand = new DeleteCommand({
              TableName: tableName,
              Key: { id: item["id"] },
            });
          } else {
            // Accounts, Categories, Transactions all use userId + id
            deleteCommand = new DeleteCommand({
              TableName: tableName,
              Key: { userId: item["userId"], id: item["id"] },
            });
          }
          await dynamoClient.send(deleteCommand);
        }
        console.log(`✓ Cleared ${tableName}`);
      }
    } catch (error) {
      console.error(`Failed to clear ${tableName}:`, error);
    }
  }

  console.log();
}

/**
 * Create 2 sample accounts (EUR)
 */
async function createAccounts(userId: string): Promise<string[]> {
  console.log("Creating 2 sample accounts (EUR)...");

  const accountsConfig = [
    {
      name: "Cash",
      currency: "EUR",
      initialBalance: 5000,
    },
    {
      name: "Bank",
      currency: "EUR",
      initialBalance: 15000,
    },
  ];

  const accountIds: string[] = [];
  for (const config of accountsConfig) {
    const account = Account.create({
      userId,
      name: config.name,
      currency: config.currency,
      initialBalance: config.initialBalance,
    });
    await accountRepository.create(account);
    accountIds.push(account.id);
    console.log(`✓ Created account: ${account.name} (${account.currency})`);
  }

  return accountIds;
}

/**
 * Create 3 income and 3 expense categories
 */
async function createCategories(userId: string): Promise<{
  income: string[];
  expense: string[];
}> {
  console.log("Creating 6 sample categories (3 income, 3 expense)...");

  const incomeNames = ["Salary", "Freelance Work", "Investment Returns"];
  const expenseNames = ["Groceries", "Utilities", "Entertainment"];

  const categoryIds = {
    income: [] as string[],
    expense: [] as string[],
  };

  // Create income categories
  for (const name of incomeNames) {
    const category = Category.create({
      userId,
      name,
      type: "INCOME",
      excludeFromReports: false,
    });
    await categoryRepository.create(category);
    categoryIds.income.push(category.id);
    console.log(`✓ Created income category: ${name}`);
  }

  // Create expense categories
  for (const name of expenseNames) {
    const category = Category.create({
      userId,
      name,
      type: "EXPENSE",
      excludeFromReports: false,
    });
    await categoryRepository.create(category);
    categoryIds.expense.push(category.id);
    console.log(`✓ Created expense category: ${name}`);
  }

  return categoryIds;
}

/**
 * Pick a random element from a non-empty array
 */
function pickRandom<T>(items: readonly T[]): T {
  const item = items[Math.floor(Math.random() * items.length)];

  if (item === undefined) {
    throw new Error("pickRandom: items must not be empty");
  }

  return item;
}

/**
 * Create transactions for each month (2 income, 18 expense)
 */
async function createTransactions(
  userId: string,
  accountIds: string[],
  categoryIds: { income: string[]; expense: string[] },
): Promise<void> {
  console.log("Creating sample transactions for current and previous month...");

  const currentMonth = Temporal.Now.plainDateISO().toPlainYearMonth();
  const previousMonth = currentMonth.subtract({ months: 1 });

  const months = [
    { yearMonth: previousMonth, label: "previous" },
    { yearMonth: currentMonth, label: "current" },
  ];

  // Expense category descriptions - descriptions match the category name
  const expenseDescriptions = {
    Groceries: [
      "Carrefour",
      "Local market fresh produce and weekly groceries",
      "Boulangerie",
      "Supermarket shopping",
    ],
    Utilities: [
      "Electricity bill",
      "Water and gas utilities monthly payment",
      "Internet provider",
    ],
    Entertainment: [
      "Cinema tickets",
      "Streaming service subscription Netflix annual",
      "Restaurant dinner",
      "Drinks at bar",
    ],
  };

  // Map expense category IDs to their names
  const expenseNames = ["Groceries", "Utilities", "Entertainment"];
  const categoryIdToName: Record<string, string> = {};
  categoryIds.expense.forEach((id, index) => {
    // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
    categoryIdToName[id] = expenseNames[index]!;
  });

  for (const monthData of months) {
    console.log(
      `\nCreating transactions for ${monthData.label} month (${monthData.yearMonth.month}/${monthData.yearMonth.year})...`,
    );

    const daysInMonth = monthData.yearMonth.daysInMonth;

    // Create 2 income transactions
    for (let i = 0; i < 2; i++) {
      const categoryId = pickRandom(categoryIds.income);
      const accountId = pickRandom(accountIds);

      // Generate random date within the month
      const day = Math.floor(Math.random() * daysInMonth) + 1;
      const dateString = toDateString(
        monthData.yearMonth.toPlainDate({ day }).toString(),
      );

      // Generate random income amount
      const amount = Math.round((Math.random() * 4000 + 500) * 100) / 100; // €500-€4500

      const result = await transactionService.createTransaction(
        {
          accountId,
          categoryId,
          type: "INCOME",
          amount,
          date: dateString,
        },
        userId,
      );

      Result.getOrThrowWith(result, (error) => new Error(error));
    }

    // Create 30 expense transactions
    for (let i = 0; i < 30; i++) {
      const categoryId = pickRandom(categoryIds.expense);
      const accountId = pickRandom(accountIds);

      // Generate random date within the month
      const day = Math.floor(Math.random() * daysInMonth) + 1;
      const dateString = toDateString(
        monthData.yearMonth.toPlainDate({ day }).toString(),
      );

      // Generate random expense amount
      const amount = Math.round((Math.random() * 300 + 10) * 100) / 100; // €10-€310

      // Get description based on the specific category
      // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
      const categoryName = categoryIdToName[categoryId]!;
      const categoryDescriptions =
        expenseDescriptions[categoryName as keyof typeof expenseDescriptions];
      const description =
        Math.random() < 0.45
          ? categoryDescriptions[
              Math.floor(Math.random() * categoryDescriptions.length)
            ]
          : undefined;

      const result = await transactionService.createTransaction(
        {
          accountId,
          categoryId,
          type: "EXPENSE",
          amount,
          date: dateString,
          ...(description && { description }),
        },
        userId,
      );

      Result.getOrThrowWith(result, (error) => new Error(error));
    }

    console.log(
      `✓ Created 32 transactions for ${monthData.label} month (2 income, 30 expense)`,
    );
  }
}

/**
 * Main seed function
 */
async function main() {
  try {
    // Validate environment
    if (process.env["NODE_ENV"] !== "development") {
      console.error(
        "❌ Error: Database seeding is only allowed in development mode",
      );
      console.error(
        `Current environment: ${process.env["NODE_ENV"] || "unknown"}`,
      );
      console.error("Set NODE_ENV=development to run this script");
      process.exit(1);
    }

    console.log("Starting database seed...\n");

    // Truncate existing data
    await truncateTables();

    // Create the dev user when DEV_USER_EMAIL is not blank, like the first sign-in.
    // The user must exist in Cognito.
    // Otherwise nobody can sign in to see the sample data.
    const devUserEmail = process.env["DEV_USER_EMAIL"]?.trim();
    if (devUserEmail) {
      console.log("Creating the dev user from DEV_USER_EMAIL...\n");
      Result.getOrThrowWith(
        await userService.ensureUser(normalizeAndValidateEmail(devUserEmail)),
        (error) => new Error(error),
      );
    }

    // Get existing users
    console.log("Fetching existing users from database...\n");
    const users = await userRepository.findMany();

    if (users.length === 0) {
      console.warn("⚠️  No users found in the database");
      console.warn("Please create users via the frontend application first.\n");
      console.log("ℹ️  To seed data, please:");
      console.log("  1. Start the backend: npm run dev");
      console.log("  2. Sign up a new user via the frontend application");
      console.log("  3. Run: npm run db:seed");
      process.exit(0);
    }

    console.log(`Found ${users.length} user(s) in the database:\n`);
    users.forEach((user) => {
      console.log(`  • ${user.email} (ID: ${user.id})`);
    });
    console.log();

    // Create sample data for each user
    for (const user of users) {
      console.log(`\n📊 Creating sample data for user: ${user.email}`);
      console.log("─".repeat(60));

      const accountIds = await createAccounts(user.id);
      const categoryIds = await createCategories(user.id);
      await createTransactions(user.id, accountIds, categoryIds);

      console.log(`✓ Completed for user: ${user.email}\n`);
    }

    console.log("✓ Database seeding completed successfully!");
    console.log(`\n✓ Created sample data for ${users.length} user(s)`);
  } catch (error: unknown) {
    console.error("❌ Error seeding database:", error);
    if (typeof error === "object" && error !== null && "message" in error) {
      console.error("Details:", (error as Error).message);
    }
    process.exit(1);
  }
}

if (import.meta.main) {
  main();
}
