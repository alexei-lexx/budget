# Design

## Context

The Transactions page and the Assistant use the same agent to create a transaction from text.
The Telegram bot gets this agent through the Assistant.
See proposal.md for the motivation.

OpenSpec does not let a MODIFIED requirement lose scenarios.
Archive does not change the Purpose of an existing spec.

## Goals / Non-Goals

**Goals:**

- Each inference rule is in one spec only
- Each existing scenario keeps a place, or a more general scenario replaces it

**Non-Goals:**

- Agreement between the specs and the code where they already differ (see Known Differences)

## Decisions

### 1. The new spec contains only inference rules

The new spec tells when a transaction is created and with which fields.
The page specs tell how the user enters the text and sees the result.
For example, the new spec says "no transaction is created", the Transactions page shows an error, and the Assistant explains the problem in its answer.

Alternative: move the input UI too.
Rejected, because the Assistant has the same UI requirements and would still need its own copy.

### 2. References name the domain

`transactions` and `assistant` each have one sentence that refers to "the rules in the Transaction from Text domain".
The sentence is in the requirement text, so it is binding.
No tool checks references, so they do not name single requirements that can change.
The new spec does not list its callers.

### 3. Two requirements in `transactions` get new names

Two requirements mix page behavior with inference rules.
They must lose scenarios, so the delta removes them and adds replacements with new names.

| Removed                                               | Page behavior                        | Inference rules                                                                            |
| ----------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------------------------ |
| Natural Language Transaction Creation                 | Transaction Creation from Text Input | Transaction Inference from Text, One Transaction per Description, Amount Breakdown in Text |
| Voice Input for Natural Language Transaction Creation | Voice Input on the Transactions Page | Voice Amount Validation                                                                    |

### 4. Merged wording

Where the two copies differ, the new spec uses one text:

- **Voice history lookup**: `assistant` says "same category or account", `transactions` says "similar past transactions"; the new spec says "similar past transactions"
- **Failed creation on the Transactions page**: one general scenario replaces the scenarios for no accounts, a missing amount, and alternative amounts
- **Missing details in the Assistant**: the scenario no longer lists the category as a required detail, because the agent can create a transaction without a category
- **Short text in the Assistant**: a scenario for "gym" stays in `assistant`, because the Assistant must first recognize the text as a transaction
- **Long descriptions**: the new requirements are shorter than the old ones to stay below the 500-character limit; the examples are in the scenarios

## Known Differences

This change keeps these existing problems:

- **Retry**: the spec says that a retry after a failed attempt creates the transaction, but the agent can call the creation tool only once per run
- **Default period**: the `assistant` spec says that the default is the current month, but the Assistant prompt says to ask the user
- **Several amounts**: "meat 2 and milk 3 euro" gives one transaction, but "coffee 5€ and lunch 12€" gives two in the Assistant; no rule tells when the Assistant splits the text
- **Voice submission in the Assistant**: one `assistant` scenario says that a transcript is submitted "identically to a keyboard submission", but the submission has a voice origin flag

## Risks / Trade-offs

- [A rule gets lost in the move] → Task 2.1 compares each removed scenario with the new specs
- [A reference becomes stale after a rename of the domain] → Only two sentences refer to the domain, and a text search finds them
- [The input UI requirements stay duplicated] → Accepted, because these copies have not drifted in a way that affects the rules
