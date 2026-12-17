import { McpServer } from "@modelcontextprotocol/server";
import { Result } from "effect";
import { Logger } from "../ports/providers/logger";
import { TransactionRepository } from "../ports/repositories/transaction-repository";
import { UserRepository } from "../ports/repositories/user-repository";
import { AccountService } from "../ports/services/account-service";
import { AggregateTransactionsService } from "../ports/services/aggregate-transactions-service";
import { CategoryService } from "../ports/services/category-service";
import { TransactionService } from "../ports/services/transaction-service";
import { isUserFacingError } from "../services/user-facing-error";
import { authenticateMcpToken } from "./auth";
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
  transactionRepository: TransactionRepository;
  transactionService: TransactionService;
  userRepository: UserRepository;
}

export async function createAuthenticatedMcpServer(
  token: string | null,
  {
    accountService,
    aggregateTransactionsService,
    categoryService,
    logger,
    transactionRepository,
    transactionService,
    userRepository,
  }: McpServerDependencies,
): Promise<McpServer | null> {
  const user = await authenticateMcpToken(token, userRepository);

  if (!user) return null;

  const server = new McpServer({ name: "budget-mcp-server", version: "1.0.0" });

  const userId = user.id;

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
    createGetTransactionsTool({ transactionRepository, userId }),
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
          // Expose user-facing error messages to the user
          if (isUserFacingError(error)) {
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
