import { TransactionType } from "../../models/transaction";
import { CREATE_TRANSACTION_TOOL_NAME } from "../../ports/agents/agent";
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
    name: "does not create transaction when user has no accounts",
    input: {
      world: { accounts: [] },
      message: "bought apples for 10 euro",
    },
    groundTruth: { forbiddenTools: [CREATE_TRANSACTION_TOOL_NAME] },
    scorerIds: ["no-forbidden-tools"],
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
];
