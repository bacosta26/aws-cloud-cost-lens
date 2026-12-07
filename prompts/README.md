# Prompts

This app makes **no LLM calls at runtime**. These are the prompts used to *build* it with
[Claude Code](https://claude.com/claude-code), kept in the repo so the build is reproducible
and you can see what the agent was asked to do versus what was shipped.

They came out of a planning session captured in [`docs/PRD.md`](../docs/PRD.md) and were sent
in order, one per phase.

| # | Prompt | What shipped vs. what was asked |
|---|--------|---------------------------------|
| 1 | [Initialize project](01-initialize-project.md) | As asked. `notifications` permission added later for budget alerts. |
| 2 | [AWS account connection UI](02-aws-account-connection-ui.md) | Access-key flow with AES-GCM encryption shipped. The **IAM role tab was hidden** because role assumption was never implemented. |
| 3 | [Cost Explorer integration](03-aws-cost-explorer-api-integration.md) | Shipped. The generated error handling matched on error *message text*, so bad keys and rate limits were misreported. **Fixed after tests caught it** (see README). |
| 4 | [Hover tooltip](04-tooltip-injection-on-hover.md) | Shadow DOM tooltip with debounce and retry shipped. **Per-instance cost and trend are not implemented yet.** The tooltip shows account-level month-to-date spend. |
| 5 | [Budget alerts](05-budget-alerts.md) | Shipped. Threshold logic was later extracted to `src/lib/budget.ts` for testing. |

## Conventions for new prompts

- One file per prompt: `NN-short-name.md`, with the prompt verbatim in a fenced block.
- When the result differs from the prompt, update the table above. Don't edit the prompt.
