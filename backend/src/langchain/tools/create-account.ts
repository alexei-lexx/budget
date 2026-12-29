import { createCreateAccountTool as createMastraCreateAccountTool } from "../../mastra/tools/create-account";
import { AccountService } from "../../ports/services/account-service";
import { toLangChainTool } from "./to-langchain-tool";

export const createCreateAccountTool = ({
  accountService,
}: {
  accountService: AccountService;
}) => toLangChainTool(createMastraCreateAccountTool({ accountService }));
