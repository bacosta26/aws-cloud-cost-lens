# AWS CloudCost Lens

[![CI](https://github.com/bacosta26/aws-cloud-cost-lens/actions/workflows/ci.yml/badge.svg)](https://github.com/bacosta26/aws-cloud-cost-lens/actions/workflows/ci.yml)

A Chrome extension that brings AWS Cost Explorer data into the AWS Console: month-to-date spend
and a month-end projection on hover over EC2 instances, plus budget tracking and alerts in the
popup, so you don't have to switch over to the billing dashboard.

**Live demo:** _TODO: link (Chrome Web Store listing or demo video)_

![Screenshot or GIF of the hover tooltip in the EC2 console](docs/screenshot.png)
<!-- TODO: add docs/screenshot.png (or a .gif of hovering an EC2 row) -->

## Tech stack

| Layer | Choice |
|-------|--------|
| Extension | Chrome Manifest V3 (service worker, content script, popup) |
| UI | React 18, TypeScript, Tailwind CSS, shadcn-style components, Radix Tabs |
| Build | Vite 6 + `@crxjs/vite-plugin` |
| AWS | AWS SDK v3 (`@aws-sdk/client-cost-explorer`): `GetCostAndUsage`, `GetCostForecast` |
| Storage | IndexedDB via Dexie (response cache), `chrome.storage.local` (settings, encrypted credentials) |
| Security | Web Crypto API (AES-GCM, 256-bit) for stored credentials |
| Testing / CI | Vitest + jsdom, GitHub Actions (typecheck, test, build) |

## Architecture

```
 AWS Console tab                      Extension                                AWS
┌──────────────────────┐   message   ┌───────────────────────────────┐  HTTPS  ┌────────────────┐
│ content script       │ ──────────▶ │ background service worker     │ ──────▶ │ Cost Explorer  │
│ • parse EC2 rows     │ ◀────────── │ • Cost Explorer client        │ ◀────── │ (us-east-1)    │
│ • Shadow-DOM tooltip │             │ • retry + error classification│         └────────────────┘
└──────────────────────┘             │ • 4h IndexedDB cache          │
┌──────────────────────┐   message   │ • budget alarm (every 4h)     │──▶ notifications + badge
│ popup (React)        │ ──────────▶ │                               │
│ • connect account    │ ◀────────── └───────────────┬───────────────┘
│ • budget + MTD spend │                             │
│ • budget settings    │                 chrome.storage.local
└──────────────────────┘                 (AES-GCM encrypted keys, budget config)
```

- **Only the service worker talks to AWS.** The content script and popup send typed messages
  (`src/types/index.ts`), so credentials never reach the AWS Console page.
- **Cost-aware by design.** Each Cost Explorer request costs $0.01, so responses are cached in
  IndexedDB for 4 hours, keyed by account and date range. Manual refresh bypasses the cache.
- **Data handling.** The daily, service-grouped Cost Explorer response is collapsed into
  per-service totals (`src/lib/costParsing.ts`). Month-end projection uses AWS's forecast API
  and falls back to a linear daily-average projection when there isn't enough history.
- **Resilience.** Requests retry with exponential backoff and jitter. AWS errors are classified by
  error code: bad credentials fail fast, and throttling gets a clear rate-limit message.

## How I built it with Claude Code

- **Planning (with AI):** I worked with an AI assistant to shape the product: problem, personas,
  MVP scope, architecture and phased build plan. The result is in [`docs/PRD.md`](docs/PRD.md).
- **Building (Claude Code):** Claude Code wrote the application from scratch, one phase at a
  time, from the five prompts in [`/prompts`](prompts/README.md). The table there records where
  the shipped code differs from what was asked.
- **My contributions and review:**
  - I helped design the **credential encryption approach**: AES-GCM through the Web Crypto
    API, with credentials encrypted before they're written to `chrome.storage.local`.
  - During review I had Claude Code add **unit tests and CI** around the core logic, built
    from the error shapes the AWS SDK really throws. Those tests exposed the bug below.
- **Repo conventions for the agent** are in [`CLAUDE.md`](CLAUDE.md).

## A mistake I caught

The build prompt asked for "user-friendly errors for invalid credentials" and "exponential
backoff for rate limits". Claude's `withRetry` looked right and read well: it lowercased the
error **message** and searched it for strings like `invalidclienttokenid` and `throttl`.

When I added tests using the error shapes the AWS SDK actually throws, two of them failed:

| Scenario | What AWS returns | What the user saw |
|----------|------------------|-------------------|
| Mistyped access key | `UnrecognizedClientException`: "The security token included in the request is invalid." | 4 retries with backoff, then *"Request failed after 4 attempts"* (a network error) |
| Cost Explorer throttling | `LimitExceededException`: "Rate exceeded" | Generic network error, never the rate-limit message |

The keywords it searched for were AWS error **codes**, which never appear in the message text.
So the most common setup mistake, a bad key, was reported as a network problem. I had it switch
to classifying errors by `err.name` (the stable AWS error code), with message matching kept only
as a fallback. The failing tests are now regression tests in
[`src/lib/__tests__/retry.test.ts`](src/lib/__tests__/retry.test.ts).

**Lesson:** generated error handling is easy to accept because it reads plausibly. Tests built
from the real API's error contract are what showed it was wrong.

## Run it locally

**Prerequisites:** Node 20.19+ and Chrome.

```bash
git clone https://github.com/bacosta26/aws-cloud-cost-lens.git
cd aws-cloud-cost-lens
npm install
npm run build        # or `npm run dev` to rebuild on change
```

1. Open `chrome://extensions`, turn on **Developer mode**, click **Load unpacked**, and choose `dist/`.
2. Create an IAM user with read-only Cost Explorer access:
   ```json
   {
     "Version": "2012-10-17",
     "Statement": [
       { "Effect": "Allow", "Action": ["ce:GetCostAndUsage", "ce:GetCostForecast"], "Resource": "*" }
     ]
   }
   ```
3. Open the extension popup, then **Connect**, and paste the access key.
4. Visit the EC2 Instances page in the AWS Console and hover over a row.

> Cost Explorer must be enabled on the account, and each API call costs $0.01. The cache keeps
> normal use to a few calls a day.

```bash
npm test             # unit tests
npm run typecheck
```

## Limitations and next steps

- **Tooltip shows account-level spend.** Per-instance cost (Cost Explorer `RESOURCE_ID`
  granularity) and week-over-week trend aren't implemented yet.
- **Access keys only.** IAM role assumption is not implemented.
- **Credential encryption is at-rest obfuscation.** The AES key is stored in
  `chrome.storage.local` next to the ciphertext. That stops casual inspection, not an attacker
  with access to the browser profile. A stronger design would use short-lived STS credentials
  or a user passphrase.
- **Popup dashboard tab is a placeholder.** The 7-day by-service view is wired in the service
  worker (`getCostByService`) but not yet rendered. Live spend appears in the Budget tab.
- **EC2 only** for hover tooltips. RDS, S3 and Lambda are planned.
