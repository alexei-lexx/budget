# Evidence

One experiment ran all 40 cases without an error.
Each case has exactly one score, from its own scorer.

- **Agent model**: `openai:gpt-6-luna`
- **Judge model**: `bedrock:openai.gpt-oss-120b-1:0`

| Scorer               | Cases | Score 1 | Score below 1 |
| -------------------- | ----- | ------- | ------------- |
| `tool-calls-match`   | 29    | 29      | 0             |
| `no-forbidden-tools` | 8     | 8       | 0             |
| `judge-rating`       | 3     | 3       | 0             |

A temporary script found no differences between the LangChain cases and the Mastra cases, except those that decision 4 of `design.md` allows.
