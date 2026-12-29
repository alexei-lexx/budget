import { MastraError } from "@mastra/core/error";
import type { ToolHooks } from "@mastra/core/tools";
import { Logger } from "../../ports/crosscut/logger";
import { isBadInputError } from "../../utils/is-bad-input-error";

// Exposes messages of bad input errors to the model so it can self-correct.
// Logs everything else and throws a generic error instead,
// so internal error details never reach the model.
export function createToolErrorHook(
  logger: Logger,
): NonNullable<ToolHooks["afterToolCall"]> {
  return ({ toolName, error }) => {
    if (!error) {
      return;
    }

    // Mastra wraps errors that tools throw.
    const cause = error instanceof MastraError ? error.cause : error;

    if (isBadInputError(cause)) {
      throw cause;
    }

    logger.error(`Error in ${toolName} tool:`, cause);

    throw new Error(`Tool '${toolName}' failed unexpectedly.`);
  };
}
