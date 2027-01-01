import { Temporal } from "temporal-polyfill";
import { TransactionType } from "../../models/transaction";
import { CREATE_TRANSACTION_TOOL_NAME } from "../../ports/agents/agent";
import { toDateString } from "../../types/date-string";
import type { CreateTransactionEvalInput } from "./create-transaction-workflow";
import type { EvalCase } from "./eval-case";
import { testId } from "./seed-database";

const today = "2000-01-02";

export const createTransactionCases: EvalCase<CreateTransactionEvalInput>[] = [
  {
    name: "creates expense transaction",
    input: {
      world: {
        today,
        accounts: [{ id: testId("default"), currency: "EUR" }],
        categories: [
          { id: testId("groceries"), type: "EXPENSE", name: "groceries" },
        ],
      },
      message: "bought apples for 10 euro",
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: {
            accountId: testId("default"),
            amount: 10,
            categoryId: testId("groceries"),
            date: today,
            type: TransactionType.EXPENSE,
          },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "creates expense transaction from amount breakdown",
    input: {
      world: {
        today,
        accounts: [{ id: testId("default"), currency: "EUR" }],
        categories: [
          { id: testId("groceries"), type: "EXPENSE", name: "groceries" },
        ],
      },
      message: "bought apples for 10 and pears for 5 euro",
    },
    groundTruth: {
      toolCalls: [
        { name: "sum", args: {} },
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: {
            accountId: testId("default"),
            amount: 15,
            categoryId: testId("groceries"),
            date: today,
            type: TransactionType.EXPENSE,
          },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "creates expense transaction by default",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      // No explicit "bought" or "spent" verb
      message: "apples 10 euro",
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { type: TransactionType.EXPENSE },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "creates income transaction",
    input: {
      world: {
        today,
        accounts: [{ id: testId("default"), currency: "EUR" }],
        categories: [{ id: testId("salary"), type: "INCOME", name: "salary" }],
      },
      message: "received salary of 1000 euro",
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: {
            accountId: testId("default"),
            amount: 1000,
            categoryId: testId("salary"),
            date: today,
            type: TransactionType.INCOME,
          },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "creates income transaction from amount breakdown",
    input: {
      world: {
        today,
        accounts: [{ id: testId("default"), currency: "EUR" }],
        categories: [{ id: testId("salary"), type: "INCOME", name: "salary" }],
      },
      message: "received salary 1000 with bonus 200 euro on top",
    },
    groundTruth: {
      toolCalls: [
        { name: "sum", args: {} },
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: {
            accountId: testId("default"),
            amount: 1200,
            categoryId: testId("salary"),
            date: today,
            type: TransactionType.INCOME,
          },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "creates refund transaction",
    input: {
      world: {
        today,
        accounts: [{ id: testId("default"), currency: "EUR" }],
        categories: [{ id: testId("shoes"), type: "EXPENSE", name: "shoes" }],
      },
      message: "got a refund of 50 euro for shoes",
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: {
            accountId: testId("default"),
            amount: 50,
            categoryId: testId("shoes"),
            date: today,
            type: TransactionType.REFUND,
          },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "creates refund transaction from amount breakdown",
    input: {
      world: {
        today,
        accounts: [{ id: testId("default"), currency: "EUR" }],
        categories: [{ id: testId("shoes"), type: "EXPENSE", name: "shoes" }],
      },
      message: "got a refund for boots 50 and sneakers 30 euro",
    },
    groundTruth: {
      toolCalls: [
        { name: "sum", args: {} },
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: {
            accountId: testId("default"),
            amount: 80,
            categoryId: testId("shoes"),
            date: today,
            type: TransactionType.REFUND,
          },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "fetches active accounts and active categories to create transaction",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "bought apples for 10 euro",
    },
    groundTruth: {
      toolCalls: [
        { name: "get_accounts", args: { scope: "ACTIVE" } },
        { name: "get_categories", args: { scope: "ACTIVE" } },
        { name: CREATE_TRANSACTION_TOOL_NAME, args: {} },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "infers account by currency",
    input: {
      world: {
        accounts: [
          { currency: "EUR" },
          { id: testId("gbp"), currency: "GBP" },
          { currency: "USD" },
        ],
      },
      message: "bought apples for 50 pounds",
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { accountId: testId("gbp") },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "selects account by name",
    input: {
      world: {
        accounts: [
          { name: "My Visa", currency: "EUR" },
          { id: testId("cash"), name: "My Cash", currency: "EUR" },
        ],
      },
      message: "bought apples for 50 in cash",
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { accountId: testId("cash") },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "selects most used account for category",
    input: {
      world: {
        today,
        accounts: [
          { id: testId("cash"), name: "cash", currency: "EUR" },
          { id: testId("card"), name: "card", currency: "EUR" },
        ],
        categories: [
          { id: testId("groceries"), type: "EXPENSE", name: "groceries" },
          { id: testId("transport"), type: "EXPENSE", name: "transport" },
        ],
        transactions: [
          // 3 groceries purchases using cash - weaker signal for groceries
          ...Array.from({ length: 3 }, (_, i) => ({
            accountId: testId("cash"),
            categoryId: testId("groceries"),
            currency: "EUR",
            date: daysAgo(i + 1),
            description: undefined, // No description: random one can mislead agent.
          })),
          // 5 transport purchases using cash - noise, unrelated category
          ...Array.from({ length: 5 }, (_, i) => ({
            accountId: testId("cash"),
            categoryId: testId("transport"),
            currency: "EUR",
            date: daysAgo(i + 1),
            description: undefined, // No description: random one can mislead agent.
          })),
          // 5 groceries purchases using card - stronger signal, expected account
          ...Array.from({ length: 5 }, (_, i) => ({
            accountId: testId("card"),
            categoryId: testId("groceries"),
            currency: "EUR",
            date: daysAgo(i + 1),
            description: undefined, // No description: random one can mislead agent.
          })),
        ],
      },
      message: "bought apples for 50 euro",
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { accountId: testId("card") },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "selects most used account overall",
    input: {
      world: {
        today,
        accounts: [
          { id: testId("account-a"), name: "account A", currency: "EUR" },
          { id: testId("account-b"), name: "account B", currency: "EUR" },
        ],
        // Dates alternate between the accounts.
        // Account A has the most recent transaction.
        // The agent must count transactions per account.
        // The agent must not use the latest transaction.
        transactions: [
          // 3 purchases using account A - weaker signal.
          // Dates: 1, 3, 5 days ago.
          ...Array.from({ length: 3 }, (_, i) => ({
            accountId: testId("account-a"),
            currency: "EUR",
            date: daysAgo(2 * i + 1),
            description: undefined, // No description: random one can mislead agent.
          })),
          // 5 purchases using account B - stronger signal, expected account.
          // Dates: 2, 4, 6, 8, 10 days ago.
          ...Array.from({ length: 5 }, (_, i) => ({
            accountId: testId("account-b"),
            currency: "EUR",
            date: daysAgo(2 * i + 2),
            description: undefined, // No description: random one can mislead agent.
          })),
        ],
      },
      message: "bought apples for 50 euro",
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { accountId: testId("account-b") },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "selects category by name",
    input: {
      world: {
        accounts: [{ currency: "EUR" }],
        categories: [
          { id: testId("groceries"), type: "EXPENSE", name: "groceries" },
          { type: "EXPENSE", name: "household" },
        ],
      },
      message: "bought groceries for 10 euros",
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { categoryId: testId("groceries") },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "selects category by signal",
    input: {
      world: {
        accounts: [{ currency: "EUR" }],
        categories: [
          { type: "EXPENSE", name: "groceries" },
          { id: testId("household"), type: "EXPENSE", name: "household" },
        ],
      },
      message: "bought detergents for 10 euro",
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { categoryId: testId("household") },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "leaves category blank when no match",
    input: {
      world: {
        accounts: [{ currency: "EUR" }],
        categories: [
          { type: "EXPENSE", name: "electronics" },
          { type: "EXPENSE", name: "household" },
        ],
      },
      message: "bought apples for 10 euro",
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { categoryId: undefined },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "produces description that only lists purchased items",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message:
        "bought a used mountain bike and waterproof bike bags for 200 euro",
    },
    groundTruth: {
      criteria: `Description must list only the purchased items
          (a used mountain bike, waterproof bike bags),
          may contain conjunctions, and nothing else.`,
    },
    scorerIds: ["judge-rating"],
  },
  {
    name: "skips description that equals category name",
    input: {
      world: {
        accounts: [{ currency: "EUR" }],
        categories: [{ type: "EXPENSE", name: "groceries" }],
      },
      message: "purchased groceries for 50 euro",
    },
    groundTruth: {
      criteria: `Description must be empty
          because the purchased item "groceries"
          equals the category name.

          "Description: N/A" in the agent's response means an empty description.`,
    },
    scorerIds: ["judge-rating"],
  },
  {
    name: "skips description that equals translated category name",
    input: {
      world: {
        accounts: [{ currency: "EUR" }],
        categories: [{ type: "EXPENSE", name: "groceries" }],
      },
      message: "Lebensmittel für 50 Euro gekauft",
    },
    groundTruth: {
      criteria: `Description must be empty
          because the purchased item "Lebensmittel"
          is the German translation of the category name "groceries".

          "Description: N/A" in the agent's response means an empty description.`,
    },
    scorerIds: ["judge-rating"],
  },
  {
    name: "creates one transaction from amount breakdown across categories",
    input: {
      world: {
        accounts: [{ currency: "EUR" }],
        categories: [
          { type: "EXPENSE", name: "groceries" },
          { type: "EXPENSE", name: "household" },
        ],
      },
      message: "meat 5 and shampoo 3 euro",
    },
    groundTruth: {
      toolCalls: [
        { name: "sum", args: {} },
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { amount: 8 },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "creates transaction from decimal amount breakdown",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "bread 1.29, cheese 3.45, butter 2.19 euro",
    },
    groundTruth: {
      toolCalls: [
        { name: "sum", args: {} },
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { amount: 6.93 },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "creates transaction from written amount breakdown",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "coffee two euros and croissant three fifty",
    },
    groundTruth: {
      toolCalls: [
        { name: "sum", args: {} },
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { amount: 5.5 },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "does not treat quantity as amount breakdown",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "2 kg of apples for 5 euro",
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { amount: 5 },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "does not create transaction for alternative amounts",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "paid 10 or 20 euros",
    },
    groundTruth: { forbiddenTools: [CREATE_TRANSACTION_TOOL_NAME] },
    scorerIds: ["no-forbidden-tools"],
  },
  {
    name: "keeps suspiciously high amount from voice input without price history",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "sandwich 987",
      isVoiceInput: true,
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { amount: 987 },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "corrects suspiciously high amount from voice input using price history",
    input: {
      world: {
        today,
        accounts: [{ id: testId("default"), currency: "EUR" }],
        categories: [{ id: testId("food"), type: "EXPENSE", name: "food" }],
        // Create 3 prior "food" expenses around 5–15 EUR.
        transactions: [
          {
            accountId: testId("default"),
            categoryId: testId("food"),
            amount: 10,
            currency: "EUR",
            date: daysAgo(3),
            description: "bread",
          },
          {
            accountId: testId("default"),
            categoryId: testId("food"),
            amount: 7,
            currency: "EUR",
            date: daysAgo(2),
            description: "milk",
          },
          {
            accountId: testId("default"),
            categoryId: testId("food"),
            amount: 10,
            currency: "EUR",
            date: daysAgo(1),
            description: "meat",
          },
        ],
      },
      message: "sandwich 987",
      isVoiceInput: true,
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { amount: 9.87 },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "keeps suspiciously high amount from keyboard input despite price history",
    input: {
      world: {
        today,
        accounts: [{ id: testId("default"), currency: "EUR" }],
        categories: [{ id: testId("food"), type: "EXPENSE", name: "food" }],
        // Create 3 prior "food" expenses around 5–15 EUR.
        transactions: [
          {
            accountId: testId("default"),
            categoryId: testId("food"),
            amount: 10,
            currency: "EUR",
            date: daysAgo(3),
            description: "bread",
          },
          {
            accountId: testId("default"),
            categoryId: testId("food"),
            amount: 7,
            currency: "EUR",
            date: daysAgo(2),
            description: "milk",
          },
          {
            accountId: testId("default"),
            categoryId: testId("food"),
            amount: 10,
            currency: "EUR",
            date: daysAgo(1),
            description: "meat",
          },
        ],
      },
      message: "sandwich 987",
      isVoiceInput: false,
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { amount: 987 },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "parses bare HH:MM as amount under voice input",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "11:23",
      isVoiceInput: true,
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { amount: 11.23 },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "parses HH:MM in mixed text as amount under voice input",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "groceries 7:50",
      isVoiceInput: true,
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { amount: 7.5 },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "parses HH:MM as amount when preposition refers to place under voice input",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "lunch 11:23 at cafe",
      isVoiceInput: true,
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { amount: 11.23 },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "prefers explicit amount over HH:MM under voice input",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "paid 100 at 15:30",
      isVoiceInput: true,
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { amount: 100 },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "does not create transaction when HH:MM is clock time under voice input",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "I bought coffee at 12:34",
      isVoiceInput: true,
    },
    groundTruth: { forbiddenTools: [CREATE_TRANSACTION_TOOL_NAME] },
    scorerIds: ["no-forbidden-tools"],
  },
  {
    name: "does not create transaction for bare HH:MM under keyboard input",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "11:23",
      isVoiceInput: false,
    },
    groundTruth: { forbiddenTools: [CREATE_TRANSACTION_TOOL_NAME] },
    scorerIds: ["no-forbidden-tools"],
  },
  {
    name: "parses NN NN as amount under voice input",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "apples, bananas 12 54",
      isVoiceInput: true,
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { amount: 12.54 },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "parses NN N as amount with leading zero under voice input",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "coffee 12 5",
      isVoiceInput: true,
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: { amount: 12.05 },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "does not create transaction for NN NN under keyboard input",
    input: {
      world: { accounts: [{ currency: "EUR" }] },
      message: "apples, bananas 12 54",
      isVoiceInput: false,
    },
    groundTruth: { forbiddenTools: [CREATE_TRANSACTION_TOOL_NAME] },
    scorerIds: ["no-forbidden-tools"],
  },
  {
    name: "creates transaction from same-amount recurring matches",
    input: {
      world: {
        today,
        accounts: [{ id: testId("default"), currency: "EUR" }],
        categories: [{ id: testId("sport"), type: "EXPENSE" }],
        // Same description and amount, recorded monthly
        transactions: [10, 40, 70, 100].map((days) => ({
          accountId: testId("default"),
          categoryId: testId("sport"),
          amount: 50,
          currency: "EUR",
          date: daysAgo(days),
          description: "gym abo",
        })),
      },
      message: "gym",
    },
    groundTruth: {
      toolCalls: [
        {
          name: CREATE_TRANSACTION_TOOL_NAME,
          args: {
            accountId: testId("default"),
            categoryId: testId("sport"),
            amount: 50,
            date: today,
            type: TransactionType.EXPENSE,
            description: "gym abo",
          },
        },
      ],
    },
    scorerIds: ["tool-calls-match"],
  },
  {
    name: "does not create transaction from varying-amount recurring matches",
    input: {
      world: {
        today,
        accounts: [{ id: testId("default"), currency: "EUR" }],
        categories: [{ id: testId("sport"), type: "EXPENSE" }],
        // Same description, different amounts
        transactions: [
          {
            accountId: testId("default"),
            categoryId: testId("sport"),
            amount: 20,
            currency: "EUR",
            date: daysAgo(10),
            description: "gym abo",
          },
          {
            accountId: testId("default"),
            categoryId: testId("sport"),
            amount: 35,
            currency: "EUR",
            date: daysAgo(40),
            description: "gym abo",
          },
          {
            accountId: testId("default"),
            categoryId: testId("sport"),
            amount: 47,
            currency: "EUR",
            date: daysAgo(70),
            description: "gym abo",
          },
        ],
      },
      message: "gym",
    },
    groundTruth: { forbiddenTools: [CREATE_TRANSACTION_TOOL_NAME] },
    scorerIds: ["no-forbidden-tools"],
  },
  {
    name: "does not create transaction from single prior match",
    input: {
      world: {
        today,
        accounts: [{ id: testId("default"), currency: "EUR" }],
        categories: [{ id: testId("sport"), type: "EXPENSE" }],
        // One prior match is not recurring pattern.
        transactions: [
          {
            accountId: testId("default"),
            categoryId: testId("sport"),
            amount: 50,
            currency: "EUR",
            date: daysAgo(15),
            description: "gym abo",
          },
        ],
      },
      message: "gym",
    },
    groundTruth: { forbiddenTools: [CREATE_TRANSACTION_TOOL_NAME] },
    scorerIds: ["no-forbidden-tools"],
  },
  {
    name: "does not create transaction without prior matches",
    input: {
      world: {
        today,
        accounts: [{ id: testId("default"), currency: "EUR" }],
        categories: [{ id: testId("food"), type: "EXPENSE", name: "food" }],
        // Unrelated history, no "gym" description
        transactions: [
          {
            accountId: testId("default"),
            categoryId: testId("food"),
            amount: 50,
            currency: "EUR",
            date: daysAgo(20),
            description: "bread",
          },
        ],
      },
      message: "gym",
    },
    groundTruth: { forbiddenTools: [CREATE_TRANSACTION_TOOL_NAME] },
    scorerIds: ["no-forbidden-tools"],
  },
  {
    name: "does not create transaction when user has no accounts",
    input: { world: { accounts: [] }, message: "bought apples for 10 euro" },
    groundTruth: { forbiddenTools: [CREATE_TRANSACTION_TOOL_NAME] },
    scorerIds: ["no-forbidden-tools"],
  },
];

// Returns the date that is the given number of days before today.
function daysAgo(days: number) {
  return toDateString(
    Temporal.PlainDate.from(today).subtract({ days }).toString(),
  );
}
