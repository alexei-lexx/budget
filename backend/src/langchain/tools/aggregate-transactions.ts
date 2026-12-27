import { createAggregateTransactionsTool as createMastraAggregateTransactionsTool } from "../../mastra/tools/aggregate-transactions";
import { AggregateTransactionsService } from "../../ports/services/aggregate-transactions-service";
import { toLangChainTool } from "./to-langchain-tool";

export const createAggregateTransactionsTool = ({
  aggregateTransactionsService,
}: {
  aggregateTransactionsService: AggregateTransactionsService;
}) =>
  toLangChainTool(
    createMastraAggregateTransactionsTool({ aggregateTransactionsService }),
  );
