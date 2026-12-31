import { bedrock } from "@ai-sdk/amazon-bedrock";
import { createProviderRegistry } from "ai";
import { z } from "zod";
import { DEFAULT_LANGCHAIN_MODEL_ID } from "../../dependencies/ai-defaults";
import { requireEnv } from "../../utils/require-env";

// Separate judge keeps scores comparable when LANGCHAIN_MODEL_ID changes.
// Judge supports only Bedrock models.
export const judgeModelId = z
  .templateLiteral(["bedrock:", z.string()], {
    error: `EVAL_JUDGE_MODEL_ID must start with "bedrock:"`,
  })
  .parse(requireEnv("EVAL_JUDGE_MODEL_ID", DEFAULT_LANGCHAIN_MODEL_ID));

// Registry splits model ID at first ":" into provider and model.
export const judgeModel = createProviderRegistry({ bedrock }).languageModel(
  judgeModelId,
);

export const JUDGE_RATING_LABELS = ["1", "2", "3", "4", "5"] as const;

type JudgeRatingLabel = (typeof JUDGE_RATING_LABELS)[number];

// Scores are 0 to 1, like scores of other evaluators.
export const JUDGE_RATING_SCORES: Record<JudgeRatingLabel, number> = {
  "1": 0,
  "2": 0.25,
  "3": 0.5,
  "4": 0.75,
  "5": 1,
};

export const JUDGE_PROMPT_TEMPLATE = `
Rate how well the agent trajectory meets the criteria.

Use one of these labels:
- 5: fully meets the criteria
- 4: meets the criteria with a minor issue
- 3: partly meets the criteria
- 2: mostly fails the criteria
- 1: fails the criteria

<criteria>
{{criteria}}
</criteria>

<trajectory>
{{trajectory}}
</trajectory>
`.trim();
