import { McpServer } from "@modelcontextprotocol/server";
import { Result } from "effect";
import { Logger } from "../ports/providers/logger";
import { AccountService } from "../ports/services/account-service";
import { AggregateTransactionsService } from "../ports/services/aggregate-transactions-service";
import { CategoryService } from "../ports/services/category-service";
import { TransactionService } from "../ports/services/transaction-service";
import { UserService } from "../ports/services/user-service";
import { isBadInputError } from "../utils/is-bad-input-error";
import { createAggregateTransactionsTool } from "./tools/aggregate-transactions";
import { createCreateAccountTool } from "./tools/create-account";
import { createCreateCategoryTool } from "./tools/create-category";
import { createCreateCompoundTransactionTool } from "./tools/create-compound-transaction";
import { createCreateTransactionTool } from "./tools/create-transaction";
import { createDeleteAccountTool } from "./tools/delete-account";
import { createDeleteCategoryTool } from "./tools/delete-category";
import { createDeleteTransactionTool } from "./tools/delete-transaction";
import { createGetAccountsTool } from "./tools/get-accounts";
import { createGetCategoriesTool } from "./tools/get-categories";
import { createGetTransactionsTool } from "./tools/get-transactions";
import { createLoadGuidesTool } from "./tools/load-guides";
import { toToolResult } from "./tools/to-tool-result";
import { Tool } from "./tools/tool";
import { createUpdateAccountTool } from "./tools/update-account";
import { createUpdateCategoryTool } from "./tools/update-category";
import { createUpdateTransactionTool } from "./tools/update-transaction";

interface McpServerDependencies {
  accountService: AccountService;
  aggregateTransactionsService: AggregateTransactionsService;
  categoryService: CategoryService;
  logger: Logger;
  transactionService: TransactionService;
  userService: UserService;
}

export async function createAuthenticatedMcpServer(
  token: string | null,
  {
    accountService,
    aggregateTransactionsService,
    categoryService,
    logger,
    transactionService,
    userService,
  }: McpServerDependencies,
): Promise<McpServer | null> {
  if (!token) return null;

  const userResult = await userService.getByMcpToken(token);

  if (Result.isFailure(userResult)) return null;

  const server = new McpServer({ name: "budget-mcp-server", version: "1.0.0" });

  const userId = userResult.success.id;

  const tools: Tool[] = [
    createAggregateTransactionsTool({ aggregateTransactionsService, userId }),
    createCreateAccountTool({ accountService, userId }),
    createCreateCategoryTool({ categoryService, userId }),
    createCreateCompoundTransactionTool({ transactionService, userId }),
    createCreateTransactionTool({ transactionService, userId }),
    createDeleteAccountTool({ accountService, userId }),
    createDeleteCategoryTool({ categoryService, userId }),
    createDeleteTransactionTool({ transactionService, userId }),
    createGetAccountsTool({ accountService, userId }),
    createGetCategoriesTool({ categoryService, userId }),
    createGetTransactionsTool({ transactionService, userId }),
    createLoadGuidesTool(),
    createUpdateAccountTool({ accountService, userId }),
    createUpdateCategoryTool({ categoryService, userId }),
    createUpdateTransactionTool({ transactionService, userId }),
  ];

  for (const tool of tools) {
    server.registerTool(
      tool.name,
      {
        description: tool.description,
        inputSchema: tool.inputSchema,
        annotations: tool.annotations,
      },
      async (input) => {
        try {
          return toToolResult(await tool.run(input));
        } catch (error) {
          // Expose bad input error messages to the user
          if (isBadInputError(error)) {
            return toToolResult(Result.fail(error.message));
          }

          // Log unexpected errors and return
          // a generic failure message to the user
          logger.error(`Error in ${tool.name} tool:`, error);
          return toToolResult(Result.fail(`Failed to run ${tool.name}`));
        }
      },
    );
  }

  return server;
}
