import { createUpdateAccountTool as createMastraUpdateAccountTool } from "../../mastra/tools/update-account";
import { AccountService } from "../../ports/services/account-service";
import { toLangChainTool } from "./to-langchain-tool";

export const createUpdateAccountTool = ({
  accountService,
}: {
  accountService: AccountService;
}) => toLangChainTool(createMastraUpdateAccountTool({ accountService }));
