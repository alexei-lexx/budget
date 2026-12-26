import { Mastra } from "@mastra/core";
import { createGetAccountsTool } from "../mastra/tools/get-accounts";
import { createSingleton } from "../utils/dependency-injection";
import { resolveAccountService } from "./services";

export const resolveMastra = createSingleton(
  () =>
    new Mastra({
      tools: { get_accounts: createGetAccountsTool(resolveAccountService()) },
    }),
);
