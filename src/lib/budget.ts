import type { BudgetConfig } from "@/types";

export type BudgetLevel = "ok" | "warning" | "exceeded";

export interface BudgetStatus {
  level: BudgetLevel;
  /** Spend as a fraction of the budget (1 = 100%). */
  percentUsed: number;
}

/**
 * Decide whether month-to-date spend should trigger a budget alert.
 * A non-positive budget never alerts (the settings UI requires >= $1).
 */
export function evaluateBudget(
  totalCost: number,
  config: Pick<BudgetConfig, "monthlyBudget" | "alertThreshold">
): BudgetStatus {
  if (config.monthlyBudget <= 0) return { level: "ok", percentUsed: 0 };

  const percentUsed = totalCost / config.monthlyBudget;
  if (percentUsed >= 1) return { level: "exceeded", percentUsed };
  if (percentUsed >= config.alertThreshold / 100) return { level: "warning", percentUsed };
  return { level: "ok", percentUsed };
}
