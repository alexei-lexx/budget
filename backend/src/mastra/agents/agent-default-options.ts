import type { AgentExecutionOptions } from "@mastra/core/agent";

// The settings belong to the agent, not to the model,
// so they stay when the model picker of Mastra Studio replaces the model.
export function createAgentDefaultOptions(
  modelSettings: AgentExecutionOptions["modelSettings"],
) {
  return {
    // The longest path in the create-transaction prompt needs about 10 steps.
    // The Mastra default of 5 stops it before it creates the transaction.
    maxSteps: 20,
    modelSettings,
    // Models of other providers ignore these options.
    providerOptions: {
      openai: {
        // Makes the reasoning readable in traces.
        reasoningSummary: "auto",
        // Prevents storage of user data at OpenAI.
        store: false,
      },
    },
  };
}
