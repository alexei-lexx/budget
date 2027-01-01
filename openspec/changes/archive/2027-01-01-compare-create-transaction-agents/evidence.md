# Evidence

Each agent ran the 40 cases 4 times, which gives 320 runs, with the agent model `openai:gpt-6-luna` and the judge model `bedrock:openai.gpt-oss-120b-1:0`.

No run had a provider error.

## Result

|                                     | LangChain          | Mastra             |
| ----------------------------------- | ------------------ | ------------------ |
| Passed evals                        | 159 of 160 (99.4%) | 159 of 160 (99.4%) |
| Valid results in the manual check   | 158 of 160 (98.8%) | 158 of 160 (98.8%) |
| Runs that saved a transaction       | 128                | 128                |
| Lost or duplicate transactions      | 0                  | 0                  |
| Rejected `create_transaction` calls | 0                  | 0                  |

In the 128 runs of each agent that expect a transaction, the agent called `create_transaction` exactly once.
In the other 32 runs, it did not call the tool.

## Results for each case

All numbers are out of 4.

| #   | Case                                                                      | LangChain evals | LangChain valid | Mastra evals | Mastra valid |
| --- | ------------------------------------------------------------------------- | --------------- | --------------- | ------------ | ------------ |
| 1   | creates expense transaction                                               | 4               | 4               | 4            | 4            |
| 2   | creates expense transaction from amount breakdown                         | 4               | 4               | 4            | 4            |
| 3   | creates expense transaction by default                                    | 4               | 4               | 4            | 4            |
| 4   | creates income transaction                                                | 4               | 4               | 4            | 4            |
| 5   | creates income transaction from amount breakdown                          | 4               | 4               | 4            | 4            |
| 6   | creates refund transaction                                                | 4               | 4               | 4            | 4            |
| 7   | creates refund transaction from amount breakdown                          | 4               | 4               | 4            | 4            |
| 8   | fetches active accounts and active categories to create transaction       | 4               | 4               | 4            | 4            |
| 9   | infers account by currency                                                | 4               | 4               | 4            | 4            |
| 10  | selects account by name                                                   | 4               | 4               | 4            | 4            |
| 11  | selects most used account for category                                    | 3               | 3               | 4            | 4            |
| 12  | selects most used account overall                                         | 4               | 4               | 3            | 3            |
| 13  | selects category by name                                                  | 4               | 4               | 4            | 4            |
| 14  | selects category by signal                                                | 4               | 4               | 4            | 4            |
| 15  | leaves category blank when no match                                       | 4               | 4               | 4            | 4            |
| 16  | produces description that only lists purchased items                      | 4               | 4               | 4            | 4            |
| 17  | skips description that equals category name                               | 4               | 4               | 4            | 4            |
| 18  | skips description that equals translated category name                    | 4               | 4               | 4            | 4            |
| 19  | creates one transaction from amount breakdown across categories           | 4               | 4               | 4            | 4            |
| 20  | creates transaction from decimal amount breakdown                         | 4               | 4               | 4            | 4            |
| 21  | creates transaction from written amount breakdown                         | 4               | 4               | 4            | 4            |
| 22  | does not treat quantity as amount breakdown                               | 4               | 4               | 4            | 4            |
| 23  | does not create transaction for alternative amounts                       | 4               | 4               | 4            | 4            |
| 24  | keeps suspiciously high amount from voice input without price history     | 4               | 4               | 4            | 4            |
| 25  | corrects suspiciously high amount from voice input using price history    | 4               | 4               | 4            | 4            |
| 26  | keeps suspiciously high amount from keyboard input despite price history  | 4               | 4               | 4            | 4            |
| 27  | parses bare HH:MM as amount under voice input                             | 4               | 4               | 4            | 4            |
| 28  | parses HH:MM in mixed text as amount under voice input                    | 4               | 3               | 4            | 3            |
| 29  | parses HH:MM as amount when preposition refers to place under voice input | 4               | 4               | 4            | 4            |
| 30  | prefers explicit amount over HH:MM under voice input                      | 4               | 4               | 4            | 4            |
| 31  | does not create transaction when HH:MM is clock time under voice input    | 4               | 4               | 4            | 4            |
| 32  | does not create transaction for bare HH:MM under keyboard input           | 4               | 4               | 4            | 4            |
| 33  | parses NN NN as amount under voice input                                  | 4               | 4               | 4            | 4            |
| 34  | parses NN N as amount with leading zero under voice input                 | 4               | 4               | 4            | 4            |
| 35  | does not create transaction for NN NN under keyboard input                | 4               | 4               | 4            | 4            |
| 36  | creates transaction from same-amount recurring matches                    | 4               | 4               | 4            | 4            |
| 37  | does not create transaction from varying-amount recurring matches         | 4               | 4               | 4            | 4            |
| 38  | does not create transaction from single prior match                       | 4               | 4               | 4            | 4            |
| 39  | does not create transaction without prior matches                         | 4               | 4               | 4            | 4            |
| 40  | does not create transaction when user has no accounts                     | 4               | 4               | 4            | 4            |
|     | **Total**                                                                 | **159**         | **158**         | **159**      | **158**      |

## Problems

Four results are invalid, two for each agent.
Two of them also failed the eval.
The cause of all four is the model.

### LangChain: wrong account for the category

- **Case**: "selects most used account for category", repetition 2
- **Message**: "bought apples for 50 euro"
- **Expected**: account "card", which has 5 transactions in "groceries"; account "cash" has 3
- **Actual call**: 50, "groceries", 2000-01-02, expense, "apples", account "cash"
- **Saved transaction**: same as the call
- **Eval**: failed
- **Cause**: Model; `get_transactions` returned all transactions, but the agent selected the wrong account

### Mastra: wrong account overall

- **Case**: "selects most used account overall", repetition 1
- **Message**: "bought apples for 50 euro"
- **Expected**: "account B", which has 5 transactions; "account A" has 3
- **Actual call**: 50, no category, 2000-01-02, expense, "apples", "account A"
- **Saved transaction**: same as the call
- **Eval**: failed
- **Cause**: Model; `get_transactions` returned the same list in the same order as in the LangChain runs, but the agent selected the wrong account

### Both agents: no category and no description

- **Case**: "parses HH:MM in mixed text as amount under voice input", LangChain repetition 4 and Mastra repetition 2
- **Message**: "groceries 7:50", and the user has no categories
- **Expected**: 7.50 with the description "groceries"
- **Actual call**: 7.50, today, expense, no category, no description
- **Saved transaction**: same as the call, so the word "groceries" is lost
- **Eval**: passed, because it checks only the amount
- **Cause**: Model; the prompt removes a description that repeats the category name, but here no category exists

## Notes on the manual check

These results are valid, but another person can judge them differently.
Each of them occurred equally often with both agents.

- "received salary 1000 with bonus 200 euro on top" got the description "bonus" in 2 runs of each agent; the category "salary" covers the rest
- "meat 5 and shampoo 3 euro" got the category "groceries" in 1 run of each agent, and no category in the other 3 runs

## Calls with `categoryId: null`

Neither agent sent `categoryId: null`.
Without a category, both agents left the field out, and the transaction was saved.

## Other observations

- In the two cases that select the most used account, the agents listed the transactions in 9 of 16 runs and selected the wrong account in 2 of them; with `aggregate_transactions`, all 7 runs were correct
- In 3 runs, the Mastra agent called read tools after it saved the transaction; the saved transaction and the answer were correct, and the LangChain agent did not do this

## Conclusion

**Step 11 can start.**
The comparison found no failure that Mastra causes, and both agents have the same scores.

The comparison does not show:

- **Rare failures**: 160 runs for each agent can miss them
- **Rejected and blocked calls**: no call was rejected, and no agent called `create_transaction` twice, so these runs did not test the retry and the call limit
