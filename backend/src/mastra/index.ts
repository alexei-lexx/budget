import { resolveMastra } from "../dependencies/mastra";
import { createTransactionWorkflow } from "./evals/create-transaction-workflow";
import { judgeRatingScorer } from "./evals/scorers/judge-rating";
import { noForbiddenToolsScorer } from "./evals/scorers/no-forbidden-tools";
import { toolCallsMatchScorer } from "./evals/scorers/tool-calls-match";

// The Mastra CLI loads this file and expects an export with this name.
export const mastra = resolveMastra();

// Only Mastra Studio needs the evals, so the app does not load them.
mastra.addWorkflow(createTransactionWorkflow);
mastra.addScorer(judgeRatingScorer);
mastra.addScorer(noForbiddenToolsScorer);
mastra.addScorer(toolCallsMatchScorer);
