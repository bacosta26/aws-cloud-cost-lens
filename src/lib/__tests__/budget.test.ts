import { describe, it, expect } from "vitest";
import { evaluateBudget } from "../budget";

const config = { monthlyBudget: 1000, alertThreshold: 80 };

describe("evaluateBudget", () => {
  it("is ok below the alert threshold", () => {
    expect(evaluateBudget(500, config)).toEqual({ level: "ok", percentUsed: 0.5 });
  });

  it("warns at exactly the threshold", () => {
    expect(evaluateBudget(800, config).level).toBe("warning");
  });

  it("reports exceeded at exactly 100% and above", () => {
    expect(evaluateBudget(1000, config).level).toBe("exceeded");
    expect(evaluateBudget(1500, config)).toEqual({ level: "exceeded", percentUsed: 1.5 });
  });

  it("respects a custom threshold", () => {
    expect(evaluateBudget(500, { monthlyBudget: 1000, alertThreshold: 50 }).level).toBe("warning");
  });

  it("never alerts on a zero or negative budget instead of dividing by zero", () => {
    expect(evaluateBudget(10, { monthlyBudget: 0, alertThreshold: 80 })).toEqual({ level: "ok", percentUsed: 0 });
  });
});
