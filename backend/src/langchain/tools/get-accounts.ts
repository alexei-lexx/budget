import { createGetAccountsTool as createMastraGetAccountsTool } from "../../mastra/tools/get-accounts";
import { AccountService } from "../../ports/services/account-service";
import { toLangChainTool } from "./to-langchain-tool";

export const createGetAccountsTool = (accountService: AccountService) =>
  toLangChainTool(createMastraGetAccountsTool(accountService));
