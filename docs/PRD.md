<img src="https://r2cdn.perplexity.ai/pplx-full-logo-primary-dark%402x.png" style="height:64px;margin-right:32px"/>

# Yes drill deeper for idea 3 with full PRD, tech stack, and go-to-market plan. I also want clear specs for developing an MVP that I can start feeding to Claude code for building this

Now I'll create a comprehensive PRD with tech stack, GTM plan, and Claude-ready MVP specs for **Idea \#3: AWS Cost Visibility Browser Extension**.

# AWS CloudCost Lens - Product Requirements Document

**Version:** 1.0
**Product Type:** Chrome Extension (Manifest V3)
**Target Launch:** Q2 2026
**Primary Market:** DevOps engineers, FinOps teams, engineering leads at startups and scale-ups (\$50K–\$5M annual cloud spend)

***

## Executive Summary

AWS CloudCost Lens is a browser extension that surfaces real-time cloud cost data directly within the AWS Console interface. Users hover over resources (EC2 instances, RDS databases, S3 buckets, Lambda functions) to see instant cost breakdowns, trends, and budget alerts without context-switching to billing dashboards.

**Market Opportunity:** Cloud cost management is a \$2B+ market growing 20%+ annually. Existing tools (CloudHealth, Vantage, CloudZero) are standalone dashboards priced at \$1,500–\$5,000/month, creating friction for daily workflows. No dominant "in-console overlay" solution exists—this is a fresh angle with low saturation.[^1][^2][^3][^4]

**Business Model:** Freemium SaaS with tiered pricing:

- **Free:** Single AWS account, 7-day cost history, basic tooltips
- **Pro (\$49/user/mo):** Multi-account, 90-day history, budget alerts, Slack integration
- **Team (\$299/mo for 5 users):** Shared budgets, team dashboards, SSO
- **Enterprise (Custom):** Custom integrations, dedicated support, MSA

**Revenue Target:** \$10K–\$30K MRR within 12 months (200–600 users at \$50–\$100/user/mo average)[^5][^6][^7][^8]

***

## Problem Statement

### Current Pain Points

1. **Context-switching fatigue:** DevOps engineers provision resources in AWS Console, then switch to Cost Explorer or third-party dashboards to check spend—breaking flow and wasting 5–15 minutes per check.[^9][^1]
2. **Bill shock:** Teams discover runaway costs only after monthly bill arrives; 30%+ of cloud spend is waste.[^2][^3][^9]
3. **Lack of real-time visibility:** Cost Explorer has 24–48 hour lag; engineers can't see "what will this cost right now?" when making decisions.[^10][^11]
4. **Heavy tooling overhead:** Standalone cost tools require setup, onboarding, separate logins—too much friction for small teams.[^4][^1][^2]

### Target User Personas

**Primary: "DevOps Dan" (Individual Contributor)**

- Age: 28–40, DevOps Engineer or SRE at 20–200 person startup/scale-up
- Lives in AWS Console 4+ hours/day provisioning, debugging, optimizing resources
- Pain: "I spin up an RDS instance without knowing it'll cost \$450/month until bill arrives"
- Goal: See costs in real-time without leaving Console, catch expensive mistakes before they happen
- Budget authority: Can expense \$50–\$100/month tools without approval

**Secondary: "FinOps Fiona" (Team Lead)**

- Age: 32–45, Engineering Manager or FinOps Lead at 50–500 person company
- Pain: "My team overspends because they don't think about costs when provisioning"
- Goal: Team-wide cost awareness, shared budgets, alerts when teams exceed thresholds
- Budget authority: \$500–\$2,000/month for team tools

**Tertiary: "Startup Steve" (Founder/CTO)**

- Age: 30–50, Technical co-founder at early-stage startup (<50 people)
- Pain: "AWS bills are unpredictable and I don't know what's driving costs"
- Goal: Simple, lightweight cost visibility without heavy tooling or dedicated FinOps hire
- Budget authority: \$100–\$500/month for essential tools

***

## Solution Overview

### Core Value Proposition

**"See AWS costs in real-time, right where you work. No context switching, no surprises."**

### MVP Feature Set (V1.0 - Launch Target: 8 weeks)

#### 1. **Real-Time Cost Tooltips**

- **What:** Hover over any AWS resource (EC2, RDS, S3, Lambda, EBS volumes) in AWS Console → see tooltip with:
    - Current month-to-date cost
    - Daily/weekly trend (↑ 18% this week)
    - Projected month-end cost
    - Resource metadata (instance type, region, tags)
- **Where:** Works on EC2 dashboard, RDS dashboard, S3 bucket list, Lambda function list
- **How:** Content script injects hover listeners on resource rows; background service worker calls AWS Cost Explorer API on hover; tooltip rendered via Shadow DOM overlay


#### 2. **AWS Account Connection**

- **What:** Users connect their AWS account via IAM role or access keys (read-only Cost Explorer permissions)
- **Flow:**

1. Install extension → Click "Connect AWS Account"
2. Choose: "Create IAM Role" (recommended) or "Use Access Keys"
3. For IAM: Copy CloudFormation stack URL → launch in AWS → grant `ce:GetCostAndUsage` permission → paste Role ARN back into extension
4. For Access Keys: Paste Access Key ID + Secret (stored encrypted in Chrome storage)
- **Security:** Extension never sends credentials to external servers; all API calls browser-direct to AWS endpoints


#### 3. **Budget Alerts (Badge Notifications)**

- **What:** Set monthly budget threshold (\$500, \$1,000, \$5,000); extension badge turns red when 80% threshold reached
- **Triggers:** Check spend every 4 hours (background service worker alarm); show browser notification if threshold crossed
- **Settings:** Configure in extension popup (click extension icon → "Set Budget" → enter amount)


#### 4. **7-Day Cost History Dashboard**

- **What:** Click extension icon → see mini-dashboard with last 7 days spend by service (pie chart + table)
- **Details:** Total spend, top 5 services, daily trend sparkline
- **Limitation (MVP):** Free tier limited to 7 days; Pro tier unlocks 90 days


#### 5. **Single AWS Account Support (MVP)**

- **What:** Connect one AWS account per user
- **Upgrade Path:** Pro tier unlocks multi-account (up to 10 accounts with account switcher)

***

## Technical Architecture

### Tech Stack

#### **Frontend (Chrome Extension)**

| Component | Technology | Rationale |
| :-- | :-- | :-- |
| **Manifest** | Manifest V3 | Required for Chrome Web Store approval; service workers improve performance[^12][^13][^14] |
| **UI Framework** | React 18 + TypeScript | Modern, type-safe, component-based; good Shadow DOM support via `react-dom/client` |
| **Styling** | Tailwind CSS + shadcn/ui | Utility-first CSS prevents style conflicts with AWS Console; shadcn for toast notifications, modals |
| **State Management** | Zustand | Lightweight, simple API for extension popup and options page state |
| **Build Tool** | Vite + CRXJS plugin | Fast HMR during dev; CRXJS handles Manifest V3 bundling automatically |
| **Charts** | Recharts | Lightweight React charting for cost trend visualizations |

#### **Backend / Data Layer**

| Component | Technology | Rationale |
| :-- | :-- | :-- |
| **AWS SDK** | `@aws-sdk/client-cost-explorer` (v3) | Official AWS SDK; modular imports keep bundle size small[^15][^16][^17] |
| **Authentication** | AWS IAM roles or access keys | Standard AWS auth pattern; browser-direct API calls (no proxy server needed for MVP)[^18][^19] |
| **Data Storage** | Chrome Storage API (`chrome.storage.local`) | Persist user config (AWS creds, budget thresholds, account metadata) locally; encrypted via Chrome's native encryption |
| **Caching** | IndexedDB (via Dexie.js) | Cache AWS Cost Explorer responses (expensive API; \$0.01 per request[^10]); 4-hour TTL to balance freshness vs cost |

#### **Optional Backend (Post-MVP)**

| Component | Technology | Rationale |
| :-- | :-- | :-- |
| **API Proxy** | Node.js + Express + AWS Lambda | Centralize AWS API calls for team plans (share cost data across users, reduce per-user API costs) |
| **Database** | PostgreSQL (Supabase) | Store team budgets, shared alerts, usage analytics for Team/Enterprise tiers |
| **Auth** | Clerk or Supabase Auth | User accounts, team management, subscription billing |
| **Payments** | Stripe Billing | Subscription management, usage-based billing if needed |


***

## AWS Cost Explorer API Integration

### Key API Endpoints

#### 1. **`GetCostAndUsage`** - Primary API for cost data[^15][^11][^17][^10]

**Purpose:** Fetch cost/usage data for date ranges, grouped by service, resource tags, or dimensions

**Request Example:**

```javascript
import { CostExplorerClient, GetCostAndUsageCommand } from "@aws-sdk/client-cost-explorer";

const client = new CostExplorerClient({ 
  region: "us-east-1",
  credentials: {
    accessKeyId: userAccessKey,
    secretAccessKey: userSecretKey
  }
});

const command = new GetCostAndUsageCommand({
  TimePeriod: {
    Start: "2026-02-01",
    End: "2026-02-06"
  },
  Granularity: "DAILY",
  Metrics: ["UnblendedCost"],
  GroupBy: [
    { Type: "DIMENSION", Key: "SERVICE" }
  ]
});

const response = await client.send(command);
```

**Response Structure:**

```json
{
  "ResultsByTime": [
    {
      "TimePeriod": { "Start": "2026-02-01", "End": "2026-02-02" },
      "Groups": [
        {
          "Keys": ["Amazon Elastic Compute Cloud - Compute"],
          "Metrics": { "UnblendedCost": { "Amount": "15.234", "Unit": "USD" } }
        }
      ]
    }
  ]
}
```


#### 2. **`GetCostForecast`** - Projected end-of-month costs[^17][^15]

**Request Example:**

```javascript
const forecast = new GetCostForecastCommand({
  TimePeriod: {
    Start: "2026-02-06",
    End: "2026-02-28"
  },
  Metric: "UNBLENDED_COST",
  Granularity: "MONTHLY"
});
```


### IAM Permissions Required

**Minimal read-only policy for users:**

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ce:GetCostAndUsage",
        "ce:GetCostForecast",
        "ce:GetDimensionValues"
      ],
      "Resource": "*"
    }
  ]
}
```


### Cost Optimization Strategy

**API Pricing:** \$0.01 per request[^11][^10]

**Caching Strategy:**

- Cache `GetCostAndUsage` responses for 4 hours (IndexedDB)
- Aggregate calls: Fetch entire date range once, not per-resource
- Smart hover: Only call API if cache expired AND user hovers >500ms (debounce)
- **Estimated cost per user:** ~\$0.50–\$2/month (50–200 API calls)

***

## Extension Architecture Diagram

```
┌─────────────────────────────────────────────────────────────┐
│                     AWS CONSOLE (DOM)                       │
│  ┌───────────────────────────────────────────────────────┐ │
│  │  EC2 Instance Table                                   │ │
│  │  ┌────────────────┬─────────────┬──────────────────┐ │ │
│  │  │ Instance ID    │ Type        │ State            │ │ │
│  │  ├────────────────┼─────────────┼──────────────────┤ │ │
│  │  │ i-0abc123  [?] │ t3.medium   │ running          │ │ │ ← User hovers here
│  │  └────────────────┴─────────────┴──────────────────┘ │ │
│  └───────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                            ↓
                    (hover event detected)
                            ↓
┌─────────────────────────────────────────────────────────────┐
│              CONTENT SCRIPT (content.tsx)                   │
│  - Injects hover listeners on resource rows                 │
│  - Extracts resource metadata (instance ID, tags)           │
│  - Sends message to service worker: "getCostForResource"    │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│          SERVICE WORKER (background.ts)                     │
│  1. Receives message from content script                    │
│  2. Checks IndexedDB cache for cost data (4hr TTL)          │
│  3. If miss → Call AWS Cost Explorer API                    │
│  4. Cache response in IndexedDB                             │
│  5. Send cost data back to content script                   │
└─────────────────────────────────────────────────────────────┘
                            ↓
                   (if cache miss)
                            ↓
┌─────────────────────────────────────────────────────────────┐
│           AWS COST EXPLORER API                             │
│           (ce.us-east-1.amazonaws.com)                      │
│  - GetCostAndUsage (filtered by resource tags)              │
│  - Returns cost data as JSON                                │
└─────────────────────────────────────────────────────────────┘
                            ↓
┌─────────────────────────────────────────────────────────────┐
│          CONTENT SCRIPT (tooltip render)                    │
│  - Renders Shadow DOM tooltip next to hovered resource      │
│  ┌──────────────────────────────────────────────────────┐  │
│  │  💰 t3.medium Instance Cost                          │  │
│  │  Month-to-date: $127.45                              │  │
│  │  Daily avg: $4.25/day                                │  │
│  │  Trend: ↑ 12% vs last week                           │  │
│  │  Projected: $187.50 (Feb 28)                         │  │
│  └──────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```


***

## File Structure \& Component Breakdown

### Project Structure

```
aws-cloudcost-lens/
├── manifest.json                 # Manifest V3 config
├── package.json
├── tsconfig.json
├── vite.config.ts                # Vite + CRXJS
├── src/
│   ├── background/
│   │   ├── background.ts         # Service worker (API calls, caching, alarms)
│   │   └── costExplorerClient.ts # AWS SDK wrapper
│   ├── content/
│   │   ├── content.tsx           # Content script (hover listeners, tooltip render)
│   │   ├── TooltipOverlay.tsx    # React component for cost tooltip
│   │   └── resourceParsers.ts    # Extract resource metadata from AWS Console DOM
│   ├── popup/
│   │   ├── Popup.tsx             # Extension popup (7-day dashboard)
│   │   ├── BudgetSettings.tsx    # Budget configuration UI
│   │   └── AccountConnection.tsx # AWS account setup flow
│   ├── options/
│   │   └── Options.tsx           # Options page (advanced settings)
│   ├── lib/
│   │   ├── storage.ts            # Chrome Storage + IndexedDB helpers
│   │   ├── messaging.ts          # Chrome runtime messaging utils
│   │   └── encryption.ts         # Encrypt/decrypt AWS credentials
│   ├── types/
│   │   └── index.ts              # TypeScript interfaces
│   └── assets/
│       ├── icon-16.png
│       ├── icon-48.png
│       └── icon-128.png
└── public/
    └── iam-role-setup.html       # Embedded guide for IAM role creation
```


***

## MVP Development Spec (Claude-Ready)

### Phase 1: Core Extension Scaffold (Week 1)

**Goal:** Basic Manifest V3 extension that injects into AWS Console

**Tasks:**

1. Initialize Vite + React + TypeScript project with CRXJS
2. Create `manifest.json` with:
    - `manifest_version: 3`
    - `permissions: ["storage", "alarms"]`
    - `host_permissions: ["https://console.aws.amazon.com/*", "https://ce.us-east-1.amazonaws.com/*"]`
    - `content_scripts` targeting `https://console.aws.amazon.com/ec2/*`
    - `background.service_worker: "background.ts"`
3. Create service worker (`background.ts`) that logs "Extension loaded"
4. Create content script (`content.tsx`) that injects "Hello AWS" div into EC2 dashboard
5. Test: Load unpacked extension in Chrome, navigate to EC2 dashboard, verify div appears

**Acceptance Criteria:**

- Extension loads without errors in Chrome
- Console log confirms service worker active
- "Hello AWS" div visible on EC2 dashboard page

***

### Phase 2: AWS Account Connection (Week 2)

**Goal:** Users can connect AWS account and store credentials securely

**Tasks:**

1. Create `Popup.tsx` with "Connect AWS Account" button
2. Build `AccountConnection.tsx` modal with two tabs:
    - **Tab 1 (IAM Role):** Display CloudFormation template URL, input for Role ARN
    - **Tab 2 (Access Keys):** Inputs for Access Key ID + Secret Access Key
3. Implement `storage.ts`:
    - Save credentials to `chrome.storage.local` (encrypted via SubtleCrypto API)
    - Save account metadata (account ID, region, connection timestamp)
4. Create `costExplorerClient.ts`:
    - Initialize `CostExplorerClient` from `@aws-sdk/client-cost-explorer`
    - Test connection with `GetCostAndUsage` for last 7 days
    - Display success/error toast in popup
5. Test: Connect test AWS account, verify API call succeeds, check credentials encrypted in Chrome storage

**Acceptance Criteria:**

- Users can paste IAM Role ARN or Access Keys
- Extension successfully calls AWS Cost Explorer API
- Credentials stored encrypted (inspect `chrome.storage.local` shows no plaintext keys)

***

### Phase 3: Cost Data Fetching \& Caching (Week 3)

**Goal:** Fetch and cache cost data efficiently

**Tasks:**

1. Implement IndexedDB schema (via Dexie.js):
    - Table: `costCache` with fields: `{ cacheKey: string, data: object, timestamp: number }`
2. In `background.ts`, implement `getCostForDateRange()`:
    - Check IndexedDB cache first (key = `accountId:startDate:endDate`)
    - If cache hit and <4 hours old → return cached data
    - If cache miss → call `GetCostAndUsage` API, store in cache, return data
3. Implement `getCostByService()`:
    - Group costs by SERVICE dimension
    - Return top 5 services + "Other" bucket
4. Implement `getCurrentMonthSpend()`:
    - Fetch month-to-date cost (start = first day of current month, end = today)
    - Calculate daily average, project end-of-month
5. Test: Call API multiple times, verify second call uses cache (no network request)

**Acceptance Criteria:**

- Cost data cached in IndexedDB with 4-hour TTL
- API calls reduced by ~80% after initial cache warm-up
- `getCurrentMonthSpend()` returns accurate projection

***

### Phase 4: Tooltip Overlay Injection (Week 4-5)

**Goal:** Hovering over EC2 instance shows cost tooltip

**Tasks:**

1. In `content.tsx`, implement `attachHoverListeners()`:
    - Query DOM for EC2 instance table rows (selector: `table[data-testid="instances-table"] tbody tr`)
    - Add `mouseenter` listener with 500ms debounce
    - On hover, extract instance ID from row (parse `<td>` with instance ID text)
2. Send message to service worker: `chrome.runtime.sendMessage({ action: "getCostForInstance", instanceId })`
3. In `background.ts`, implement `getCostForInstance()`:
    - Filter `GetCostAndUsage` by resource tags or instance ID (if user tagged resources)
    - If no tags → return estimated cost based on instance type hourly rate × hours running
4. Create `TooltipOverlay.tsx` React component:
    - Render cost data in styled card (Tailwind CSS)
    - Use Shadow DOM to prevent AWS Console CSS conflicts (via `attachShadow()`)
5. Position tooltip next to hovered row (calculate offset from mouse position)
6. Hide tooltip on `mouseleave` after 200ms delay
7. Test: Hover over EC2 instance, verify tooltip appears with cost data

**Acceptance Criteria:**

- Tooltip renders on hover after 500ms
- Shows month-to-date cost, daily average, projected cost
- No CSS conflicts with AWS Console (Shadow DOM isolation confirmed)
- Tooltip dismisses on mouse leave

***

### Phase 5: Budget Alerts \& Notifications (Week 6)

**Goal:** Users set budget threshold, get notified when exceeded

**Tasks:**

1. In `Popup.tsx`, add "Set Budget" section:
    - Number input for monthly budget (\$)
    - Save to `chrome.storage.local`
2. In `background.ts`, register alarm (`chrome.alarms.create("checkBudget", { periodInMinutes: 240 })`)
3. On alarm trigger:
    - Fetch current month spend
    - Compare to user's budget threshold
    - If >80% → show browser notification (`chrome.notifications.create()`)
    - If >100% → update extension badge to red (`chrome.action.setBadgeBackgroundColor()`)
4. Test: Set budget to \$100, manually trigger alarm, verify notification appears

**Acceptance Criteria:**

- Users can set budget threshold in popup
- Alarm checks spend every 4 hours
- Notification appears when 80% threshold crossed
- Badge turns red when 100% exceeded

***

### Phase 6: 7-Day Dashboard in Popup (Week 7)

**Goal:** Extension popup shows mini cost dashboard

**Tasks:**

1. In `Popup.tsx`, fetch last 7 days cost data on mount
2. Render:
    - **Total spend (last 7 days):** Large number at top
    - **Pie chart:** Cost by service (top 5 + Other) using Recharts
    - **Table:** Service name, cost, % of total
    - **Sparkline:** Daily spend trend (simple line chart)
3. Add loading state (skeleton loader) while fetching data
4. Add error state if API call fails (retry button)
5. Test: Click extension icon, verify dashboard loads within 2 seconds

**Acceptance Criteria:**

- Popup displays last 7 days total spend
- Pie chart shows top 5 services
- Table lists all services with costs
- Sparkline shows daily trend

***

### Phase 7: Polish \& Chrome Web Store Prep (Week 8)

**Goal:** Production-ready MVP, submitted to Chrome Web Store

**Tasks:**

1. **UX Polish:**
    - Add loading spinners to all async actions
    - Toast notifications for success/error states
    - Empty states (e.g., "No cost data yet, connect AWS account")
2. **Error Handling:**
    - Graceful API error messages (invalid credentials, rate limits, network errors)
    - Retry logic with exponential backoff for API calls
3. **Chrome Web Store Assets:**
    - 128x128 icon (app icon)
    - 440x280 promotional tile
    - 1280x800 screenshot (tooltip in action)
    - 640x400 screenshot (popup dashboard)
    - Write store listing description (see Marketing Copy section below)
4. **Privacy Policy \& Terms:** Draft privacy policy (hosted on GitHub Pages or Notion public page)
5. **Testing:**
    - Test on multiple AWS accounts (different spend levels)
    - Test on slow network (throttle to 3G, verify caching works)
    - Cross-browser test (Chrome, Edge, Brave)
6. Submit to Chrome Web Store for review

**Acceptance Criteria:**

- Extension passes Chrome Web Store review
- No console errors in production build
- Privacy policy published and linked in manifest
- Screenshots show real AWS Console with cost overlays

***

## Go-To-Market Strategy

### Launch Phase (Weeks 1-4)

**Goal:** 100 installs, 10 paying users (\$500 MRR)

#### 1. **Pre-Launch (Week -2 to 0)**

- [ ] Build landing page (Carrd or Webflow):
    - Headline: "See AWS costs in real-time. Right in your Console."
    - 3-section structure: Problem → Solution (demo video) → Pricing
    - Loom demo video (2 min): Show hovering over EC2 instance → tooltip appears → budget alert
    - Email signup: "Get notified at launch + 20% off first year"
    - Target: 100 email signups
- [ ] Set up Stripe Billing:
    - Create 3 products: Free (no charge), Pro (\$49/mo), Team (\$299/mo)
    - Generate payment links
    - Webhook handler for subscription events (activate Pro features)


#### 2. **Launch Day (Week 1)**

- [ ] **Hacker News "Show HN":**
    - Title: "Show HN: AWS CloudCost Lens – See cloud costs in real-time in your AWS Console"
    - Post demo video + link to Chrome Web Store
    - Engage in comments for 24 hours
    - Target: 200+ upvotes, 50+ comments, 500+ installs
- [ ] **Reddit r/devops, r/aws:**
    - Post: "I built a Chrome extension to see AWS costs without leaving the Console (Show \& Tell)"
    - Include before/after screenshots
    - Respond to feedback actively
    - Target: 100 upvotes combined, 200 installs
- [ ] **Product Hunt:**
    - Launch as "Product of the Day" candidate
    - Prepare 3 teaser posts (Twitter, LinkedIn) linking to PH page
    - Ask 10 early testers to upvote/comment at 12:01am PT
    - Target: Top 10 product of the day, 300 installs


#### 3. **Email Outreach (Week 2-3)**

- [ ] Personalized cold email to 100 DevOps engineers (LinkedIn Sales Navigator):
    - Subject: "Quick question about your AWS cost workflow"
    - Body: Ask about their cost management pain points, offer free Pro tier for 3 months in exchange for feedback
    - Target: 20% reply rate, 10 signups
- [ ] Email 100 signups from landing page:
    - Subject: "AWS CloudCost Lens is live (20% off inside)"
    - Include demo video + discount code
    - Target: 10% conversion to paid (10 Pro users = \$490 MRR)


#### 4. **Content Marketing (Week 3-4)**

- [ ] Write blog post: "How I Reduced My AWS Bill by 30% in One Week"
    - Post on Medium, Dev.to, personal blog
    - Include extension as solution
    - Submit to Hacker News, r/devops
- [ ] Tweet thread: "10 hidden AWS costs you didn't know about (and how to spot them)"
    - Include extension screenshots
    - Tag AWS influencers for retweets

***

### Growth Phase (Months 2-6)

**Goal:** 1,000 installs, 100 paying users (\$5K MRR)

#### 5. **SEO \& Organic Content**

- [ ] Create comparison pages:
    - "AWS CloudCost Lens vs CloudHealth vs Vantage"
    - "Best Chrome extensions for AWS cost management"
    - Target keywords: "AWS cost management," "cloud cost visibility," "FinOps tools"
- [ ] Guest post on DevOps blogs (DZone, freeCodeCamp, LogRocket)


#### 6. **Community Engagement**

- [ ] Answer AWS cost questions on Stack Overflow, Reddit, Hacker News (mention extension when relevant)
- [ ] Sponsor AWS/DevOps meetups (\$200–\$500) with demo booth
- [ ] Attend AWS re:Invent 2026 (if budget allows): demo extension at booth


#### 7. **Referral Program**

- [ ] Implement referral system: Give 1 month free Pro for each referral that converts to paid
- [ ] Add "Share with team" button in extension popup


#### 8. **Paid Acquisition (if budget allows)**

- [ ] Google Ads: Target "AWS cost management," "cloud cost optimization" (\$500/month budget)
- [ ] LinkedIn Ads: Target DevOps Engineers, SREs at tech companies (\$300/month budget)

***

### Scale Phase (Months 7-12)

**Goal:** 3,000 installs, 300 paying users (\$15K MRR)

#### 9. **Enterprise Outreach**

- [ ] Build sales collateral (1-pager, ROI calculator, case studies)
- [ ] Cold outreach to 100 mid-market companies (\$1M–\$10M AWS spend)
- [ ] Offer custom Enterprise pilots (free for 3 months in exchange for testimonial)


#### 10. **AWS Marketplace Listing**

- [ ] List extension on AWS Marketplace as SaaS product (buyers can pay via AWS bill)
- [ ] Benefits: Enterprise procurement teams prefer AWS Marketplace (reduces vendor management overhead)


#### 11. **Integrations \& Partnerships**

- [ ] Slack integration: Daily cost digest in Slack channel
- [ ] PagerDuty integration: Alert on-call engineer when costs spike
- [ ] Partner with AWS consultancies (referral commission for recommending extension to clients)

***

## Pricing Strategy

### Free Tier

**Target:** Individual developers, hobbyists, evaluation users

**Includes:**

- Single AWS account
- 7-day cost history
- Basic cost tooltips (month-to-date, daily average)
- Manual budget alerts (no automated notifications)

**Why free tier:** Viral growth (word-of-mouth), evaluation funnel, network effects (users share with teams)

***

### Pro Tier - \$49/user/month

**Target:** Individual DevOps engineers, SREs, small team leads

**Includes:**

- Up to 10 AWS accounts
- 90-day cost history
- Advanced tooltips (cost forecasts, anomaly detection, resource recommendations)
- Automated budget alerts (email + browser notifications)
- Slack integration (daily digest)
- Priority email support

**Upgrade trigger:** "Connect second AWS account" prompt in UI → "Upgrade to Pro for multi-account support"

***

### Team Tier - \$299/month (up to 5 users, \$49/additional user)

**Target:** Engineering teams 5–50 people at startups/scale-ups

**Includes:**

- Everything in Pro
- Shared team budgets (set budget for entire team, alert all members)
- Team dashboard (shared cost visibility across team accounts)
- SSO (Google Workspace, Okta)
- Audit logs (who accessed what cost data)
- Dedicated onboarding call

**Upgrade trigger:** "Invite teammate" prompt → "Upgrade to Team for shared budgets and collaboration"

***

### Enterprise Tier - Custom Pricing (starts at \$2,000/month)

**Target:** Mid-market and enterprise companies (100–1,000+ employees, \$500K+ AWS spend)

**Includes:**

- Everything in Team
- Unlimited users
- Custom integrations (PagerDuty, Datadog, ServiceNow)
- Dedicated account manager
- SLA (99.9% uptime)
- Custom MSA and BAA (for healthcare/finance)
- Volume discounts (based on number of AWS accounts)

**Sales motion:** Inbound demo requests from landing page + outbound cold outreach to FinOps teams

***

## Marketing Copy (Chrome Web Store Listing)

### Title

**AWS CloudCost Lens - Real-Time Cloud Cost Visibility**

### Short Description (132 chars max)

See AWS costs in real-time. Hover over resources in AWS Console to see instant cost breakdowns, trends, and budget alerts.

### Detailed Description

**Stop switching between AWS Console and billing dashboards.**

AWS CloudCost Lens brings real-time cost visibility directly into your AWS Console. Hover over any resource (EC2 instances, RDS databases, S3 buckets, Lambda functions) to see instant cost data—no context switching required.

**✨ Features**

🎯 **Real-Time Cost Tooltips**
Hover over resources to see month-to-date costs, daily trends, and projected end-of-month spend.

📊 **7-Day Cost Dashboard**
Click the extension icon to view your last 7 days of AWS spend by service—pie charts, tables, and trend sparklines.

🚨 **Budget Alerts**
Set monthly budget thresholds and get notified when you're approaching the limit. No more bill shock.

🔒 **Secure \& Private**
Your AWS credentials never leave your browser. All API calls are direct to AWS endpoints—no third-party servers.

⚡ **Works Where You Work**
Integrates seamlessly with EC2, RDS, S3, and Lambda dashboards. More services coming soon.

**🚀 Get Started in 2 Minutes**

1. Install the extension
2. Connect your AWS account (IAM role or access keys)
3. Start hovering over resources to see costs instantly

**💰 Pricing**

- **Free:** Single AWS account, 7-day history, basic tooltips
- **Pro (\$49/mo):** Multi-account, 90-day history, budget alerts, Slack integration
- **Team (\$299/mo):** Shared budgets, team dashboard, SSO

**🛡️ Security \& Privacy**

- Read-only AWS permissions (only accesses Cost Explorer API)
- Credentials encrypted locally using Chrome's native encryption
- No data sent to external servers (browser-direct to AWS)
- Open-source on GitHub (coming soon)

**📧 Support**

Need help? Email support@cloudcostlens.com or visit our docs at cloudcostlens.com/docs

**⭐ Love AWS CloudCost Lens?**

Leave us a review! Your feedback helps us improve and reach more DevOps teams fighting cloud cost chaos.

***

## Success Metrics (OKRs)

### Launch (Months 0-3)

| Metric | Target | How to Measure |
| :-- | :-- | :-- |
| **Total Installs** | 500 | Chrome Web Store analytics |
| **Active Users (WAU)** | 200 (40% retention) | Track `chrome.storage.local` last active timestamp |
| **Paying Users** | 20 | Stripe subscription count |
| **MRR** | \$1,000 | Stripe MRR dashboard |
| **Hacker News Launch** | 200+ upvotes | HN page views |
| **Demo Video Views** | 1,000 | Loom analytics |

### Growth (Months 4-6)

| Metric | Target | How to Measure |
| :-- | :-- | :-- |
| **Total Installs** | 2,000 | Chrome Web Store |
| **Active Users (WAU)** | 800 | Extension analytics |
| **Paying Users** | 80 | Stripe |
| **MRR** | \$4,000 | Stripe |
| **Free → Pro Conversion** | 5% | Track upgrade events in analytics |
| **Avg Revenue Per User** | \$50 | MRR / paying users |

### Scale (Months 7-12)

| Metric | Target | How to Measure |
| :-- | :-- | :-- |
| **Total Installs** | 5,000 | Chrome Web Store |
| **Active Users (WAU)** | 2,000 | Extension analytics |
| **Paying Users** | 250 | Stripe |
| **MRR** | \$12,500 | Stripe |
| **Enterprise Customers** | 5 | Manual tracking (Notion CRM) |
| **NPS Score** | 50+ | In-app survey after 30 days usage |


***

## Risk Mitigation

### Technical Risks

| Risk | Likelihood | Impact | Mitigation |
| :-- | :-- | :-- | :-- |
| **AWS API rate limits** | Medium | High (extension stops working) | Aggressive caching (4hr TTL), exponential backoff, surface errors gracefully |
| **Chrome Web Store rejection** | Low | High (can't distribute) | Follow Manifest V3 guidelines strictly, clear privacy policy, no remote code |
| **AWS Console DOM changes** | Medium | Medium (tooltips break) | Abstract DOM selectors into config file; monitor AWS Console updates; ship hotfix within 24hrs |
| **Credential security breach** | Low | Critical (user trust lost) | Use Chrome's native encryption (SubtleCrypto), never log credentials, security audit before launch |

### Business Risks

| Risk | Likelihood | Impact | Mitigation |
| **AWS launches competing feature** | Low | Critical (product obsolete) | Focus on UX/speed (AWS Console is slow); add unique features (Slack integration, anomaly detection); pivot to multi-cloud (GCP, Azure) |
| **Low conversion free → paid** | Medium | High (no revenue) | Add friction to free tier (7-day limit vs 90-day Pro); clear upgrade prompts; free trial of Pro (14 days) |
| **High CAC, low LTV** | Medium | High (unsustainable unit economics) | Focus on organic (HN, Reddit, SEO) first; only run paid ads if LTV:CAC > 3:1; optimize onboarding funnel |

***

## Next Steps (Action Plan for You)

### Week 1: Validation \& Setup

- [ ] Run 10 customer interviews (recruit via LinkedIn, r/devops, Twitter DMs)
- [ ] Set up GitHub repo + project structure (use create-plasmo or vite + CRXJS)
- [ ] Create landing page with Loom demo placeholder (record 2-min concept video)
- [ ] Set up Stripe account + create 3 products (Free/Pro/Team)


### Week 2-8: Build MVP

- [ ] Follow Phase 1-7 spec above (feed each phase to Claude for implementation)
- [ ] Test with 3 beta users (friends or interviewees from Week 1)
- [ ] Record polished demo video (use real AWS account with cost data)


### Week 9: Launch

- [ ] Submit to Chrome Web Store
- [ ] Post to Hacker News, Reddit, Product Hunt (same day blitz)
- [ ] Email 100 signups from landing page


### Week 10-12: Iterate

- [ ] Monitor analytics (installs, activation rate, upgrade rate)
- [ ] Collect user feedback (in-app survey after 7 days usage)
- [ ] Ship 2-3 quick wins based on feedback (e.g., add RDS support if users request)

***

## Claude Code Prompts (Copy-Paste Ready)

### Prompt 1: Initialize Project

```
Create a Chrome extension project using Vite + React + TypeScript with the CRXJS plugin. The project should:

1. Use Manifest V3
2. Include a service worker (background.ts)
3. Include a content script (content.tsx) that injects into https://console.aws.amazon.com/ec2/*
4. Include a popup (Popup.tsx)
5. Use Tailwind CSS for styling
6. Set up these permissions in manifest.json:
   - storage
   - alarms
   - host_permissions for console.aws.amazon.com and ce.us-east-1.amazonaws.com

Generate the complete file structure with placeholder content for each file.
```


***

### Prompt 2: AWS Account Connection UI

```
Build the AWS account connection flow for the extension popup:

1. Create AccountConnection.tsx component with two tabs:
   - Tab 1: "IAM Role" - display instructions + input for Role ARN
   - Tab 2: "Access Keys" - inputs for Access Key ID + Secret Access Key

2. When user submits:
   - Encrypt credentials using SubtleCrypto (AES-GCM)
   - Save to chrome.storage.local as { accountId, credentials (encrypted), region, timestamp }
   - Show success toast

3. Create storage.ts helper with functions:
   - saveCredentials(creds)
   - getCredentials() - returns decrypted creds
   - clearCredentials()

Use shadcn/ui for tabs and form components. Style with Tailwind CSS.
```


***

### Prompt 3: AWS Cost Explorer API Integration

```
Implement AWS Cost Explorer API integration in background.ts:

1. Install @aws-sdk/client-cost-explorer
2. Create costExplorerClient.ts with:
   - initClient(credentials) - initializes CostExplorerClient
   - getCostForDateRange(startDate, endDate) - calls GetCostAndUsageCommand, groups by SERVICE
   - getCurrentMonthSpend() - fetches month-to-date cost, calculates daily average and projected end-of-month

3. Implement caching in storage.ts using IndexedDB (via Dexie.js):
   - Cache key: `${accountId}:${startDate}:${endDate}`
   - TTL: 4 hours
   - Check cache before API call, return cached data if fresh

4. Add error handling for:
   - Invalid credentials (show user-friendly error)
   - API rate limits (exponential backoff)
   - Network errors (retry 3 times)

Return cost data as: { totalCost: number, services: Array<{name: string, cost: number}>, dailyAverage: number, projected: number }
```


***

### Prompt 4: Tooltip Injection on Hover

```
Implement hover tooltip for EC2 instances in content.tsx:

1. Query AWS Console DOM for EC2 instance table rows (selector: `table[data-testid="instances-table"] tbody tr`)
2. Add mouseenter listener (debounced 500ms)
3. On hover:
   - Extract instance ID from row (parse <td> text)
   - Send message to service worker: chrome.runtime.sendMessage({ action: "getCostForInstance", instanceId })
   - Service worker responds with cost data
4. Render TooltipOverlay.tsx component:
   - Use Shadow DOM (attachShadow) to prevent CSS conflicts
   - Position tooltip next to mouse cursor (absolute positioning)
   - Show: month-to-date cost, daily average, trend (↑/↓ %), projected cost
   - Style with Tailwind inside Shadow DOM (inject styles into shadow root)
5. Hide tooltip on mouseleave after 200ms

Handle edge cases:
- If cost data unavailable, show "No cost data available"
- If API call fails, show error icon with retry button
```


***

### Prompt 5: Budget Alerts

```
Implement budget alerts in background.ts:

1. Create chrome alarm: chrome.alarms.create("checkBudget", { periodInMinutes: 240 })
2. On alarm trigger:
   - Fetch current month spend via getCurrentMonthSpend()
   - Get user's budget threshold from chrome.storage.local
   - If spend > 80% threshold:
     - Show browser notification: chrome.notifications.create()
     - Notification text: "You've used 85% of your $500 budget ($425 spent)"
   - If spend > 100%:
     - Update extension badge: chrome.action.setBadgeText({ text: "!" })
     - Set badge color to red: chrome.action.setBadgeBackgroundColor({ color: "#EF4444" })

3. In Popup.tsx, add "Set Budget" section:
   - Number input (validates > 0)
   - Save button → stores to chrome.storage.local
   - Show current budget + % used with progress bar

Test alarm manually with chrome.alarms.get() and trigger immediately.
```


***

Want me to generate more detailed specs for any specific component, or help you set up the initial project structure?
<span style="display:none">[^20][^21][^22][^23][^24][^25][^26][^27][^28][^29][^30][^31][^32][^33][^34][^35]</span>

<div align="center">⁂</div>

[^1]: https://cloudchipr.com/blog/best-cloud-cost-optimization-tools

[^2]: https://holori.com/20-best-finops-and-cloud-cost-management-tools-in-2025/

[^3]: https://www.cloudtoggle.com/blog-en/cloud-cost-management-softwares/

[^4]: https://cloudaware.com/blog/cloud-cost-analysis-tools/

[^5]: https://extensionpay.com/articles/browser-extensions-make-money

[^6]: https://www.amraandelma.com/extension-marketing-statistics/

[^7]: https://www.starterstory.com/ideas/browser-extension-business/success-stories

[^8]: https://hi.cipiai.com/blog/browser-extension-affiliate-programs

[^9]: https://www.mordorintelligence.com/industry-reports/software-development-tools-market

[^10]: https://docs.aws.amazon.com/cost-management/latest/userguide/ce-api.html

[^11]: https://aws.amazon.com/documentation-overview/cost-explorer/

[^12]: https://dev.to/javediqbal8381/understanding-chrome-extensions-a-developers-guide-to-manifest-v3-233l

[^13]: https://voicewriter.io/blog/the-architecture-of-chrome-extension-permissions-a-deep-dive

[^14]: https://developer.chrome.com/docs/extensions/develop/migrate/what-is-mv3

[^15]: https://boto3.amazonaws.com/v1/documentation/api/1.26.53/reference/services/ce.html

[^16]: https://www.npmjs.com/package/@aws-sdk/client-cost-explorer

[^17]: https://boto3.amazonaws.com/v1/documentation/api/latest/reference/services/ce.html

[^18]: https://docs.aws.amazon.com/sdk-for-javascript/v3/developer-guide/setting-credentials-browser.html

[^19]: https://docs.aws.amazon.com/sdk-for-javascript/v2/developer-guide/setting-credentials-browser.html

[^20]: https://www.youtube.com/watch?v=UDeWmOL19sI

[^21]: https://www.freecodecamp.org/news/how-to-build-an-advice-generator-chrome-extension-with-manifest-v3/

[^22]: https://www.nops.io/blog/cloud-cost-management-software-tools/

[^23]: https://dev.to/plasmo/injecting-ui-into-website-with-browser-extension-quickly-and-safely-2o85

[^24]: https://www.stigg.io/use-case/freemium

[^25]: https://stackoverflow.com/questions/14588277/overlaying-the-page-contents-from-google-chrome-extension

[^26]: https://www.getmonetizely.com/articles/how-to-price-developer-tools-technical-feature-gating-and-quality-based-tiers-for-saas-success

[^27]: https://www.youtube.com/watch?v=i2Z_nKRgDyU

[^28]: https://modernweb.com/using-the-aws-javascript-sdk-in-the-browser/

[^29]: https://payproglobal.com/answers/what-is-saas-freemium-pricing/

[^30]: https://www.youtube.com/watch?v=6H-duTo-gYs

[^31]: https://stackoverflow.com/questions/69787334/browser-authentication-for-aws-sdk-for-javascript-using-iam-credentials

[^32]: https://www.heavybit.com/library/article/pricing-developer-tools

[^33]: https://developer.chrome.com/docs/extensions/develop/concepts/content-scripts

[^34]: https://docs.aws.amazon.com/sdk-for-javascript/v2/developer-guide/loading-browser-credentials-cognito.html

[^35]: https://www.highalpha.com/blog/freemium-pricing-examples-and-models

