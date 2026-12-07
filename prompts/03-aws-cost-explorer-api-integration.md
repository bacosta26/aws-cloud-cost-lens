# Prompt 3: AWS Cost Explorer API Integration

Sent to Claude Code verbatim (from the [PRD](../docs/PRD.md)).

```text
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
