import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import { Bell, BellOff, RefreshCw, Loader2 } from "lucide-react";
import { BudgetConfig } from "@/types";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

export const BudgetSettings: React.FC = () => {
  const [budget, setBudget] = useState(500);
  const [threshold, setThreshold] = useState(80);
  const [enabled, setEnabled] = useState(true);
  const [currentSpend, setCurrentSpend] = useState<number | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Load saved config on mount
  useEffect(() => {
    chrome.storage.local.get(["budget"], (result) => {
      if (result.budget) {
        const config: BudgetConfig = result.budget;
        setBudget(config.monthlyBudget);
        setThreshold(config.alertThreshold);
        setEnabled(config.enabled);
      }
    });
    fetchCurrentSpend();
  }, []);

  const fetchCurrentSpend = useCallback(async () => {
    try {
      const response = await chrome.runtime.sendMessage({
        action: "getCurrentMonthSpend",
      });
      if (response?.success && response.data) {
        setCurrentSpend(response.data.totalCost);
      }
    } catch {
      // No credentials or client not ready — that's OK
    }
  }, []);

  const handleSave = async () => {
    if (budget <= 0) {
      toast.error("Budget must be greater than $0");
      return;
    }

    setIsSaving(true);
    try {
      const config: BudgetConfig = {
        monthlyBudget: budget,
        alertThreshold: threshold,
        enabled,
      };
      await chrome.storage.local.set({ budget: config });
      toast.success("Budget settings saved");
    } catch {
      toast.error("Failed to save budget settings");
    } finally {
      setIsSaving(false);
    }
  };

  const handleCheckNow = async () => {
    setIsChecking(true);
    try {
      // Clear stale cache so we always get fresh data on manual refresh
      await chrome.runtime.sendMessage({ action: "clearCache" });

      // Fetch fresh spend — bypass cache explicitly in case clear didn't propagate
      const spendResponse = await chrome.runtime.sendMessage({
        action: "getCurrentMonthSpend",
        bypassCache: true,
      });
      if (spendResponse?.success && spendResponse.data) {
        setCurrentSpend(spendResponse.data.totalCost);
      } else {
        toast.error(spendResponse?.error ?? "Failed to fetch current spend");
        return;
      }

      const response = await chrome.runtime.sendMessage({
        action: "checkBudgetNow",
      });
      if (response?.success) {
        toast.success("Budget check complete");
      } else {
        toast.error(response?.error ?? "Budget check failed");
      }
    } catch {
      toast.error("Could not check budget — is your AWS account connected?");
    } finally {
      setIsChecking(false);
    }
  };

  // Derived values
  const percentUsed =
    currentSpend !== null && budget > 0
      ? Math.min((currentSpend / budget) * 100, 100)
      : 0;
  const isOverThreshold = percentUsed >= threshold;
  const isOverBudget = percentUsed >= 100;

  const progressColor = isOverBudget
    ? "bg-red-500"
    : isOverThreshold
      ? "bg-amber-500"
      : "bg-sky-500";

  const alertAmount = ((budget * threshold) / 100).toFixed(0);

  return (
    <div>
      <h2 className="text-base font-medium text-slate-200 mb-3">
        Budget Alerts
      </h2>

      <div className="space-y-4">
        {/* Enable toggle */}
        <button
          onClick={() => setEnabled(!enabled)}
          className={cn(
            "flex items-center gap-3 w-full px-3 py-2.5 rounded-lg transition-colors text-sm",
            enabled
              ? "bg-sky-900/30 border border-sky-700/50 text-sky-300"
              : "bg-slate-800 border border-slate-700 text-slate-400"
          )}
        >
          {enabled ? (
            <Bell className="w-4 h-4" />
          ) : (
            <BellOff className="w-4 h-4" />
          )}
          <span className="font-medium">
            {enabled ? "Budget alerts enabled" : "Budget alerts disabled"}
          </span>
        </button>

        {/* Monthly budget input */}
        <div className={cn(!enabled && "opacity-50 pointer-events-none")}>
          <Input
            label="Monthly Budget ($)"
            type="number"
            min={1}
            value={budget}
            onChange={(e) => {
              const val = Number(e.target.value);
              if (val >= 0) setBudget(val);
            }}
          />
        </div>

        {/* Alert threshold slider */}
        <div className={cn(!enabled && "opacity-50 pointer-events-none")}>
          <label className="block">
            <span className="text-xs text-slate-400">
              Alert at {threshold}% of budget (${alertAmount})
            </span>
            <input
              type="range"
              min={50}
              max={100}
              step={5}
              value={threshold}
              onChange={(e) => setThreshold(Number(e.target.value))}
              className="mt-1.5 w-full accent-sky-500"
            />
            <div className="flex justify-between text-xs text-slate-500 mt-1">
              <span>50%</span>
              <span>75%</span>
              <span>100%</span>
            </div>
          </label>
        </div>

        {/* Current spend + progress bar */}
        <div className="bg-slate-800 rounded-lg p-3 space-y-2">
          <div className="flex justify-between items-baseline">
            <span className="text-xs text-slate-400">Current month spend</span>
            <span
              className={cn(
                "text-sm font-semibold",
                isOverBudget
                  ? "text-red-400"
                  : isOverThreshold
                    ? "text-amber-400"
                    : "text-white"
              )}
            >
              {currentSpend !== null
                ? `$${currentSpend.toFixed(2)}`
                : "—"}
            </span>
          </div>

          {/* Progress bar */}
          <div className="relative">
            <div className="h-2.5 bg-slate-700 rounded-full overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  progressColor
                )}
                style={{ width: `${percentUsed}%` }}
              />
            </div>
            {/* Threshold marker */}
            {enabled && (
              <div
                className="absolute top-0 h-2.5 w-0.5 bg-slate-400"
                style={{ left: `${threshold}%` }}
                title={`Alert threshold: ${threshold}%`}
              />
            )}
          </div>

          <div className="flex justify-between text-xs text-slate-500">
            <span>$0</span>
            {currentSpend !== null && budget > 0 && (
              <span
                className={cn(
                  isOverBudget
                    ? "text-red-400"
                    : isOverThreshold
                      ? "text-amber-400"
                      : "text-slate-400"
                )}
              >
                {percentUsed.toFixed(0)}% used
              </span>
            )}
            <span>${budget.toLocaleString()}</span>
          </div>
        </div>

        {/* Action buttons */}
        <div className="flex gap-2">
          <Button
            size="full"
            onClick={handleSave}
            disabled={isSaving}
          >
            {isSaving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              "Save Settings"
            )}
          </Button>
          <Button
            variant="outline"
            size="default"
            onClick={handleCheckNow}
            disabled={isChecking}
            title="Check budget now"
          >
            {isChecking ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};
