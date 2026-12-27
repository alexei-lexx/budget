import { createGetTransactionsTool as createMastraGetTransactionsTool } from "../../mastra/tools/get-transactions";
import { TransactionService } from "../../ports/services/transaction-service";
import { toLangChainTool } from "./to-langchain-tool";

export const createGetTransactionsTool = ({
  transactionService,
}: {
  transactionService: TransactionService;
}) => toLangChainTool(createMastraGetTransactionsTool({ transactionService }));
