import type { GetCostAndUsageCommandOutput } from "@aws-sdk/client-cost-explorer";
import type { CostData, ServiceCost } from "@/types";

/**
 * Collapse a daily, service-grouped GetCostAndUsage response into per-service
 * totals (sorted by cost, descending) and an overall total.
 * dailyAverage and projected are left at 0 for the caller to fill in.
 */
export function parseGetCostAndUsageResponse(
  response: Pick<GetCostAndUsageCommandOutput, "ResultsByTime">
): CostData {
  const serviceMap = new Map<string, number>();

  for (const result of response.ResultsByTime ?? []) {
    for (const group of result.Groups ?? []) {
      const serviceName = group.Keys?.[0] ?? "Unknown";
      const amount = parseFloat(group.Metrics?.UnblendedCost?.Amount ?? "0");
      serviceMap.set(serviceName, (serviceMap.get(serviceName) ?? 0) + amount);
    }
  }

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
