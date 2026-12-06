import {
  CostExplorerClient,
  GetCostAndUsageCommand,
  GetCostForecastCommand,
  type GetCostAndUsageCommandOutput,
} from "@aws-sdk/client-cost-explorer";
import type { CostData, ServiceCost } from "@/types";
import { cacheGet, cacheSet } from "@/lib/cache";
import { withRetry, CostExplorerError } from "@/lib/retry";

interface ClientCredentials {
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  accountId?: string;
}

let client: CostExplorerClient | null = null;
let currentAccountId = "";

/**
 * Initialize (or re-initialize) the Cost Explorer client with credentials.
 * Cost Explorer API is only available in us-east-1.
 */
export function initClient(credentials: ClientCredentials): void {
  currentAccountId = credentials.accountId ?? "";
  client = new CostExplorerClient({
    region: "us-east-1", // Cost Explorer endpoint is always us-east-1
    credentials: {
      accessKeyId: credentials.accessKeyId,
      secretAccessKey: credentials.secretAccessKey,
    },
  });
}

/** Returns true if the client has been initialized. */
export function isInitialized(): boolean {
  return client !== null;
}

/**
 * Fetch aggregated cost data for a date range, grouped by AWS service.
 * Uses IndexedDB cache (4hr TTL) to minimize API calls ($0.01 each).
 */
export async function getCostForDateRange(
  startDate: string,
  endDate: string,
  bypassCache = false
): Promise<CostData> {
  if (!client) {
    throw new CostExplorerError(
      "Cost Explorer client not initialized. Connect your AWS account first.",
      "AUTH_ERROR"
    );
  }

  // Check cache first (skip on manual refresh)
  const cacheKey = `cost:${currentAccountId}:${startDate}:${endDate}`;
  if (!bypassCache) {
    const cached = await cacheGet<CostData>(cacheKey);
    if (cached) return cached;
  }

  // Call AWS API with retry + backoff
  const response = await withRetry(() =>
    client!.send(
      new GetCostAndUsageCommand({
        TimePeriod: { Start: startDate, End: endDate },
        Granularity: "DAILY",
        Metrics: ["UnblendedCost"],
        GroupBy: [{ Type: "DIMENSION", Key: "SERVICE" }],
      })
    )
  );

  const costData = parseGetCostAndUsageResponse(response);

  // Calculate daily average and projection
  const dayCount = daysBetween(startDate, endDate);
  costData.dailyAverage = dayCount > 0 ? costData.totalCost / dayCount : 0;

  // Cache the result
  await cacheSet(cacheKey, costData);

  return costData;
}

/**
 * Fetch the current month's spend and project the end-of-month total.
 */
export async function getCurrentMonthSpend(bypassCache = false): Promise<CostData> {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();

  const startDate = formatDate(new Date(year, month, 1));
  // Cost Explorer's end date is EXCLUSIVE — use tomorrow to include today's data
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const endDate = formatDate(tomorrow);

  console.log(`[CloudCost] Querying date range: ${startDate} → ${endDate} (bypassCache=${bypassCache})`);
  const data = await getCostForDateRange(startDate, endDate, bypassCache);
  console.log(`[CloudCost] Raw API totalCost: ${data.totalCost}, services: ${data.services.length}`);

  // Recalculate daily average based on days elapsed (not range size)
  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  if (dayOfMonth > 0) {
    data.dailyAverage = data.totalCost / dayOfMonth;
  }
  data.projected = data.dailyAverage * daysInMonth;

  // Try the forecast API for remaining days — use today (not tomorrow) as forecast start
  const todayStr = formatDate(now);
  const lastDayStr = formatDate(new Date(year, month + 1, 0));
  if (todayStr < lastDayStr) {
    try {
      const forecast = await getForecast(todayStr, lastDayStr);
      if (forecast > 0) {
        data.projected = data.totalCost + forecast;
      }
    } catch {
      // Not enough history for forecast — linear projection already set above
    }
  }

  return data;
}

/**
 * Test that the current credentials can reach Cost Explorer.
 * Makes a minimal API call (1-day range) to validate permissions.
 */
export async function testConnection(): Promise<void> {
  if (!client) {
    throw new CostExplorerError(
      "Client not initialized.",
      "AUTH_ERROR"
    );
  }

  const now = new Date();
  const end = formatDate(now);
  const start = formatDate(new Date(now.getTime() - 86_400_000)); // yesterday

  await withRetry(
    () =>
      client!.send(
        new GetCostAndUsageCommand({
          TimePeriod: { Start: start, End: end },
          Granularity: "DAILY",
          Metrics: ["UnblendedCost"],
        })
      ),
    1 // only 1 retry for connection test
  );
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

async function getForecast(
  startDate: string,
  endDate: string
): Promise<number> {
  if (!client) return 0;

  const response = await withRetry(() =>
    client!.send(
      new GetCostForecastCommand({
        TimePeriod: { Start: startDate, End: endDate },
        Metric: "UNBLENDED_COST",
        Granularity: "MONTHLY",
      })
    )
  );

  return parseFloat(response.Total?.Amount ?? "0");
}

function parseGetCostAndUsageResponse(
  response: GetCostAndUsageCommandOutput
): CostData {
  console.log(`[CloudCost] ResultsByTime count: ${response.ResultsByTime?.length ?? 0}`);
  const firstResult = response.ResultsByTime?.[0];
  if (firstResult) {
    console.log(`[CloudCost] First period: ${firstResult.TimePeriod?.Start} → ${firstResult.TimePeriod?.End}, groups: ${firstResult.Groups?.length ?? 0}, estimated: ${firstResult.Estimated}`);
  }

  const serviceMap = new Map<string, number>();

  for (const result of response.ResultsByTime ?? []) {
    for (const group of result.Groups ?? []) {
      const serviceName = group.Keys?.[0] ?? "Unknown";
      const amount = parseFloat(
        group.Metrics?.UnblendedCost?.Amount ?? "0"
      );
      serviceMap.set(
        serviceName,
        (serviceMap.get(serviceName) ?? 0) + amount
      );
    }
  }

  // Sort services by cost descending
  const services: ServiceCost[] = Array.from(serviceMap.entries())
    .map(([name, cost]) => ({ name, cost }))
    .sort((a, b) => b.cost - a.cost);

  const totalCost = services.reduce((sum, s) => sum + s.cost, 0);

  return {
    totalCost,
    services,
    dailyAverage: 0, // Calculated by caller
    projected: 0, // Calculated by caller
  };
}

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function daysBetween(start: string, end: string): number {
  const ms = new Date(end).getTime() - new Date(start).getTime();
  return Math.max(1, Math.round(ms / 86_400_000));
}
