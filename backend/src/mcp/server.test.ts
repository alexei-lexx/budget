import { Client } from "@modelcontextprotocol/client";
import {
  InMemoryTransport,
  McpServer,
  Tool,
} from "@modelcontextprotocol/server";
import { type Mocked, beforeEach, describe, expect, it, vi } from "vitest";
import { UserRepository } from "../ports/repositories/user-repository";
import { fakeUser } from "../test-utils/models/user-fakes";
import { createMockLogger } from "../test-utils/providers/logger-mocks";
import { createMockTransactionRepository } from "../test-utils/repositories/transaction-repository-mocks";
import { createMockUserRepository } from "../test-utils/repositories/user-repository-mocks";
import { createMockAccountService } from "../test-utils/services/account-service-mocks";
import { createMockAggregateTransactionsService } from "../test-utils/services/aggregate-transactions-service-mocks";
import { createMockCategoryService } from "../test-utils/services/category-service-mocks";
import { createMockTransactionService } from "../test-utils/services/transaction-service-mocks";
import { createAuthenticatedMcpServer } from "./server";

// McpServer has no public accessor for its registered tools.
// Ask over the real protocol instead, the same way a real client would.
async function listTools(server: McpServer): Promise<Tool[]> {
  // In-process transport pair: writes on one side arrive directly on the other.
  const [clientTransport, serverTransport] =
    InMemoryTransport.createLinkedPair();

  const client = new Client({ name: "test-client", version: "1.0.0" });

  // Connecting performs the real MCP initialize handshake over the transport.
  await Promise.all([
    server.connect(serverTransport),
    client.connect(clientTransport),
  ]);

  // Sends a real tools/list request.
  // The server answers with its registered tools.
  const { tools } = await client.listTools();

  return tools;
}

async function listToolNames(server: McpServer): Promise<string[]> {
  const tools = await listTools(server);

  return tools.map((tool) => tool.name);
}

describe("createAuthenticatedMcpServer", () => {
  let deps: Parameters<typeof createAuthenticatedMcpServer>[1];
  let mockUserRepository: Mocked<UserRepository>;

  beforeEach(() => {
    vi.clearAllMocks();

    mockUserRepository = createMockUserRepository();

    deps = {
      accountService: createMockAccountService(),
      aggregateTransactionsService: createMockAggregateTransactionsService(),
      categoryService: createMockCategoryService(),
      logger: createMockLogger(),
      transactionRepository: createMockTransactionRepository(),
      transactionService: createMockTransactionService(),
      userRepository: mockUserRepository,
    };
  });

  // Happy path

  it("returns server exposing all tools when token matches user", async () => {
    // Arrange
    const user = fakeUser();
    // Token matches user's stored mcpToken
    mockUserRepository.findOneByMcpToken.mockResolvedValue(user);

    // Act
    const server = await createAuthenticatedMcpServer(user.mcpToken, deps);

    // Assert
    if (!server) throw new Error("expected server to be created");

    const toolNames = await listToolNames(server);
    expect(toolNames).toHaveLength(15);
    expect(toolNames).toEqual(
      expect.arrayContaining([
        "aggregate_transactions",
        "create_account",
        "create_category",
        "create_compound_transaction",
        "create_transaction",
        "delete_account",
        "delete_category",
        "delete_transaction",
        "get_accounts",
        "get_categories",
        "get_transactions",
        "load_guides",
        "update_account",
        "update_category",
        "update_transaction",
      ]),
    );
  });

  it("marks delete tools as destructive", async () => {
    // Arrange
    const user = fakeUser();
    // Token matches user's stored mcpToken
    mockUserRepository.findOneByMcpToken.mockResolvedValue(user);

    // Act
    const server = await createAuthenticatedMcpServer(user.mcpToken, deps);

    // Assert
    const destructiveHints =
      server &&
      (await listTools(server))
        .filter((tool) => tool.name.startsWith("delete_"))
        .map((tool) => tool.annotations?.destructiveHint);

    expect(destructiveHints).toEqual([true, true, true]);
  });

  // Validation failures

  it("returns null when token is missing", async () => {
    // Act
    const server = await createAuthenticatedMcpServer(null, deps);

    // Assert
    expect(server).toBeNull();
    expect(mockUserRepository.findOneByMcpToken).not.toHaveBeenCalled();
  });

  it("returns null when token does not match any user", async () => {
    // Arrange
    mockUserRepository.findOneByMcpToken.mockResolvedValue(null);

    // Act
    const server = await createAuthenticatedMcpServer("unmatched-token", deps);

    // Assert
    expect(server).toBeNull();
  });
});
