export type ScorerId =
  "judge-rating" | "no-forbidden-tools" | "tool-calls-match";

export interface EvalCase<TInput = unknown> {
  name: string;
  input: TInput;
  groundTruth: Record<string, unknown>;
  scorerIds: ScorerId[];
}
