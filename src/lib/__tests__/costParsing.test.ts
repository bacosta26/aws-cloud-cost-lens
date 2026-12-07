import { describe, it, expect } from "vitest";
import { parseGetCostAndUsageResponse } from "../costParsing";

const day = (date: string, groups: Array<[string, string]>) => ({
  TimePeriod: { Start: date, End: date },
  Groups: groups.map(([service, amount]) => ({
    Keys: [service],
    Metrics: { UnblendedCost: { Amount: amount, Unit: "USD" } },
  })),
});

describe("parseGetCostAndUsageResponse", () => {
  it("sums each service across days and sorts by cost descending", () => {
    const result = parseGetCostAndUsageResponse({
      ResultsByTime: [
        day("2026-12-01", [["Amazon EC2", "10.50"], ["Amazon S3", "1.25"]]),
        day("2026-12-02", [["Amazon EC2", "9.50"], ["AWS Lambda", "4.00"], ["Amazon S3", "0.75"]]),
      ],
    });

    expect(result.services).toEqual([
      { name: "Amazon EC2", cost: 20 },
      { name: "AWS Lambda", cost: 4 },
      { name: "Amazon S3", cost: 2 },
    ]);
    expect(result.totalCost).toBe(26);
  });

  it("leaves dailyAverage and projected for the caller", () => {
    const result = parseGetCostAndUsageResponse({ ResultsByTime: [day("2026-12-01", [["Amazon EC2", "5"]])] });
    expect(result.dailyAverage).toBe(0);
    expect(result.projected).toBe(0);
  });

  it("returns zero totals for an empty or missing response", () => {
    expect(parseGetCostAndUsageResponse({})).toEqual({ totalCost: 0, services: [], dailyAverage: 0, projected: 0 });
    expect(parseGetCostAndUsageResponse({ ResultsByTime: [{ Groups: [] }] }).totalCost).toBe(0);
  });

  it("tolerates groups with missing keys or metrics", () => {
    const result = parseGetCostAndUsageResponse({
      ResultsByTime: [{ Groups: [{ Keys: undefined, Metrics: { UnblendedCost: { Amount: "3" } } }, { Keys: ["Amazon S3"] }] }],
    });
    expect(result.services).toEqual([
      { name: "Unknown", cost: 3 },
      { name: "Amazon S3", cost: 0 },
    ]);
  });
});
