# CLAUDE.md

Guidance for Claude Code (and humans) working in this repo.

## What this is

AWS CloudCost Lens: a Manifest V3 Chrome extension that shows AWS Cost Explorer data in the
AWS Console (hover tooltip on EC2 rows, budget tracking and alerts). The product plan is in
`docs/PRD.md`; the prompts used to build it are in `prompts/`.

## Commands

```bash
npm install
npm run dev         # vite build --watch → load dist/ as an unpacked extension
npm run build       # typecheck + production build into dist/
npm run typecheck   # tsc --noEmit
npm test            # vitest run (CI runs typecheck, test, build on every push)
```

Before finishing any change: `npm run typecheck && npm test`.

## Architecture

- `src/background/`: service worker. Owns the AWS SDK client and all Cost Explorer calls.
  `background.ts` routes messages; `costExplorerClient.ts` wraps the SDK.
- `src/content/`: content script injected on `*.console.aws.amazon.com/ec2/*`. Parses table
  rows (`resourceParsers.ts`) and renders the tooltip inside a Shadow DOM.
- `src/popup/`: React popup (connect account, budget settings with live month-to-date
  spend). The Dashboard tab is still a placeholder.
- `src/lib/`: framework-free logic: `retry.ts` (backoff + AWS error classification),
  `costParsing.ts`, `budget.ts`, `dates.ts`, `cache.ts` (Dexie/IndexedDB), `storage.ts`,
  `encryption.ts`.
- Components talk **only** through `chrome.runtime.sendMessage` using `MessageRequest`/
  `MessageResponse` in `src/types/index.ts`. Add new actions there first.

## Conventions

- Import from `src` via the `@/` alias.
- Keep pure logic in `src/lib/` with a test in `src/lib/__tests__/`. Keep `chrome.*` and SDK
  calls at the edges (background/popup/content) so the logic stays testable.
- DOM-dependent tests opt in with `// @vitest-environment jsdom`; the default is `node`.
- UI primitives in `src/components/ui/` are shadcn-style; style with Tailwind.

## AWS gotchas

- The Cost Explorer endpoint is **always `us-east-1`**, whatever region the user picks.
- Every Cost Explorer request costs **$0.01**. Results are cached in IndexedDB for 4 hours
  (`cache.ts`). Don't add calls that bypass the cache except on an explicit user refresh.
- `TimePeriod.End` is **exclusive**. To include today, pass tomorrow's date.
- Classify AWS errors by `err.name` (the error code), **not** `err.message`. Cost Explorer
  throttling is `LimitExceededException`; a bad access key is `UnrecognizedClientException`.
- Required IAM actions: `ce:GetCostAndUsage`, `ce:GetCostForecast`.

## Security

- Never commit credentials. Test with AWS's documented example keys (`AKIAIOSFODNN7EXAMPLE`).
- Don't log cost data or credentials; debug logging of cost data was deliberately removed.
- Credentials are AES-GCM encrypted in `chrome.storage.local`, but the key is stored alongside
  them. That guards against casual inspection, not a compromised profile. Don't describe it as
  stronger than that.

## Known gaps

- Per-resource cost and trend in the tooltip are not implemented (it shows account month-to-date).
- IAM role auth is hidden in the UI; only access keys work.
- Popup Dashboard tab shows hardcoded $0.00; `getCostByService` exists but isn't called.
