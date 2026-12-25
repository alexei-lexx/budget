import { dispatchCustomEvent } from "@langchain/core/callbacks/dispatch";
import { ToolInputParsingException } from "@langchain/core/tools";
import { ToolInvocationError, toolErrorMiddleware } from "langchain";
import { Logger } from "../../ports/crosscut/logger";
import { isBadInputError } from "../../utils/is-bad-input-error";

// Name of the custom callback event that carries
// the tool name and the error text that the model receives
export const TOOL_ERROR_EVENT_NAME = "tool_error";

// Exposes bad input error messages and tool input validation errors
// to the model so it can self-correct.
// Logs everything else and returns a generic message instead,
// so internal error details never reach the LLM.
// Dispatches the text that the model receives as a custom callback event,
// so the agent trace shows the same text.
export const createToolUserFacingErrorMiddleware = (logger: Logger) =>
  toolErrorMiddleware({
    onError: async (error, request) => {
      const toolName = request.toolCall.name;
      let message: string;

      if (
        // The tool node wraps input validation errors.
        // The wrapper message has the stack trace, so use the inner message.
        error instanceof ToolInvocationError &&
        error.toolError instanceof ToolInputParsingException
      ) {
        message = error.toolError.message;
      } else if (isBadInputError(error)) {
        message = error.message;
      } else {
        logger.error(`Error in ${toolName} tool:`, error);

        message = `Tool '${toolName}' failed unexpectedly.`;
      }

      await dispatchCustomEvent(TOOL_ERROR_EVENT_NAME, { toolName, message });

      return message;
    },
  });
