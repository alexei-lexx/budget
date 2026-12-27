import { createCreateTransactionTool as createMastraCreateTransactionTool } from "../../mastra/tools/create-transaction";
import { TransactionService } from "../../ports/services/transaction-service";
import { toLangChainTool } from "./to-langchain-tool";

export const createCreateTransactionTool = ({
  name,
  transactionService,
}: {
  name: string;
  transactionService: TransactionService;
}) =>
  toLangChainTool(
    createMastraCreateTransactionTool({ name, transactionService }),
  );
