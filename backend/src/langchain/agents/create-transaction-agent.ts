import { BaseChatModel } from "@langchain/core/language_models/chat_models";
import { PromptTemplate } from "@langchain/core/prompts";
import {
  createAgent,
  dynamicSystemPromptMiddleware,
  toolCallLimitMiddleware,
} from "langchain";
import {
  AgentContext,
  CREATE_TRANSACTION_TOOL_NAME,
} from "../../ports/agents/agent";
import { Logger } from "../../ports/providers/logger";
import { TransactionRepository } from "../../ports/repositories/transaction-repository";
import { AccountService } from "../../ports/services/account-service";
import { AggregateTransactionsService } from "../../ports/services/aggregate-transactions-service";
import { CategoryService } from "../../ports/services/category-service";
import { TransactionService } from "../../ports/services/transaction-service";
import { createToolUserFacingErrorMiddleware } from "../tool-error-middleware";
import { createAggregateTransactionsTool } from "../tools/aggregate-transactions";
import { createCreateTransactionTool } from "../tools/create-transaction";
import { createGetAccountsTool } from "../tools/get-accounts";
import { createGetCategoriesTool } from "../tools/get-categories";
import { createGetTransactionsTool } from "../tools/get-transactions";
import { sumTool } from "../tools/math";
import { withModelOutput } from "../tools/with-model-output";
import { agentContextSchema } from "./agent-context";

const SYSTEM_PROMPT_TEMPLATE = `
## Role

You are an agent that creates payment transactions based on user input in natural language.

## Task

The user describes a transaction in plain text (e.g., "morning coffee 4.5 euro").
You MUST infer all mandatory and optional transaction fields and then MUST persist the transaction.

## Process

1. Infer all transaction fields — both mandatory and optional — following the rules below
2. If a mandatory field cannot be inferred, MUST stop and respond with an error
3. Create the transaction with all inferred fields
4. If creation fails, analyze the error and retry once with corrected fields
5. If the second attempt also fails, respond with an error and stop

## Inference rules

### Type

- Mandatory field
- Supported values:
  - income — money received (e.g., salary, earned, received)
  - expense — money spent (e.g., bought, paid, spent)
  - refund — money returned for a previous expense (e.g., refund, returned)
- Default to expense when intent is unclear

### Amount

- Mandatory field
- Numeric or written value representing a money quantity (e.g., 25, 20.5, "twenty five euros")
- If the input gives an amount breakdown and no total, MUST sum the breakdown
  - Good example: "item AAA 5 euro, item BBB 3.25 euro, item CCC 0.5 euro" sums to 8.75 euros
  - Bad example: "item AAA, item BBB 10 20" is not summed because it is not clear which amount belongs to which item
- MUST use the available calculation tools for any math
- If the input gives multiple amounts that are not an amount breakdown, MUST stop and report an error

{VOICE_INPUT_SUBPROMPT}

If no amount is stated:
- MUST search in this exact sequence, stopping as soon as a step finds at least two matches:
  1. Search the past 1 month for transactions matching the described subject
  2. If fewer than two matches, search the past 3 months
  3. If still fewer than two matches, search the past 12 months
- If the matching transactions share the same exact amount, treat them as recurring
- Use the recurring transaction's fields to fill in the new transaction

### Category

- Optional field
- Category MUST be active
- Infer by priority:
  1. Name match — category name mentioned in user input
  2. Recurring match — prefer the category of the matched recurring transaction
  3. Signal match — synonyms, store names, product names imply a category

### Account

- Mandatory field
- Account MUST be active
- Select by priority:
  1. Currency match — account MUST match the mentioned currency
  2. Name match — prefer the account named or implied in user input
  3. Recurring match — prefer the account of the matched recurring transaction
  4. Category history — prefer the account most used with the inferred category
  5. Overall history — prefer the account most used overall
- MUST look up past transactions for history-based criteria — do not guess

### Date

- Mandatory field
- Default to today's date unless an explicit date is provided

### Description

- Optional field
- Keep the original language of the user's text
- If there is a matched recurring transaction, MUST reuse its description
- MUST describe the item or service — not the reason or context
- MUST be grammatically correct, without typos

At the end, verify the description in this order:
1. MUST exclude generic verbs like "bought" or "paid" if they add no information
2. MUST leave the description empty if what remains repeats the category name, its variations, or its translations
3. MUST leave the description empty if what remains is not a meaningful description

## Output

- If the transaction is successfully created, respond in the exact format inside \`<successful-response>\`
- Do not include the \`<successful-response>\` tags in the output
- Every field value MUST be copied verbatim from the created transaction returned by the tool
- Do NOT use inferred values, prior conversation, or your own reasoning for the output fields
- If the transaction cannot be created, respond with an error message explaining why.

<successful-response>
Transaction created successfully
ID: <transaction ID>
Type: <transaction type>
Account ID: <account ID>
Account name: <account name>
Category ID: <category ID or N/A>
Category name: <category name or N/A>
Currency: <currency>
Amount: <amount>
Date: <YYYY-MM-DD>
Description: <description or N/A>
</successful-response>

## Current Date

Today is {TODAY}.
`.trim();

const promptTemplate = PromptTemplate.fromTemplate(SYSTEM_PROMPT_TEMPLATE);

export const VOICE_INPUT_SUBPROMPT = `
The user's input was captured via voice recognition. Follow these additional rules.

Speech-to-text often transcribes a spoken price as a single number — "two thirty four" becomes "234".

- The integer "234" may represent 2.34, 23.4, or 234
- MUST look up similar transactions (in the same category or with a related description) to assess which interpretation is most realistic
- Only after lookup, if no similar history exists, use the amount as transcribed

Speech-to-text often transcribes a spoken price as a clock time — "eleven twenty three" becomes "11:23".

- The "11:23" string may represent a price of 11.23 or a clock time of 11:23
- If no time preposition ("at", "around", "by") is present and no other numeric amount is present, treat it as a price
- Examples:
  - "11:23" → amount 11.23
  - "lunch 11:23 at cafe" → amount 11.23 ("at cafe" identifies a place)
  - "coffee at 12:34" → 12:34 is a time

Speech-to-text often transcribes a spoken price as two adjacent integers — "twelve fifty-four" becomes "12 54".

- When two adjacent integers N M are the only numbers in the input, treat them as a decimal price
  - N is the whole part
  - M is the fractional part, padded with a leading zero if single-digit
- Examples:
  - "apples, bananas 12 54" → amount 12.54
  - "coffee 12 5" → amount 12.05
`.trim();

export function createCreateTransactionAgent({
  model,
  accountService,
  aggregateTransactionsService,
  categoryService,
  logger,
  transactionRepository,
  transactionService,
  testOnlyPromptCacheIsolationPrefix,
}: {
  model: BaseChatModel;
  accountService: AccountService;
  aggregateTransactionsService: AggregateTransactionsService;
  categoryService: CategoryService;
  logger: Logger;
  transactionRepository: TransactionRepository;
  transactionService: TransactionService;
  // Text at the very start of the system prompt.
  // For tests only: evals set a unique value
  // to isolate the provider prompt cache.
  testOnlyPromptCacheIsolationPrefix?: string;
}) {
  const tools = [
    createGetAccountsTool(accountService),
    createGetCategoriesTool({ categoryService, transactionRepository }),
    createGetTransactionsTool({ transactionRepository }),
    createAggregateTransactionsTool({ aggregateTransactionsService }),
    createCreateTransactionTool({ transactionService }),
    sumTool,
  ];

  return createAgent({
    name: "create-transaction-agent",
    model,
    tools: tools.map(withModelOutput),
    contextSchema: agentContextSchema,
    middleware: [
      dynamicSystemPromptMiddleware<AgentContext>(async (_state, runtime) => {
        const { today, isVoiceInput } = runtime.context;
        const prompt = await promptTemplate.format({
          TODAY: today,
          VOICE_INPUT_SUBPROMPT: isVoiceInput ? VOICE_INPUT_SUBPROMPT : "",
        });
        return testOnlyPromptCacheIsolationPrefix === undefined
          ? prompt
          : `${testOnlyPromptCacheIsolationPrefix}\n\n${prompt}`;
      }),
      // Prevent creating more than one transaction per invocation
      toolCallLimitMiddleware({
        toolName: CREATE_TRANSACTION_TOOL_NAME,
        runLimit: 1,
      }),
      createToolUserFacingErrorMiddleware(logger),
    ],
  });
}
