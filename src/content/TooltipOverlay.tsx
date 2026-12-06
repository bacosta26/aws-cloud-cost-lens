import type { TooltipData } from "@/types";

export type TooltipState =
  | { status: "hidden" }
  | { status: "loading"; resourceId: string; x: number; y: number }
  | { status: "loaded"; data: TooltipData; x: number; y: number }
  | { status: "empty"; resourceId: string; x: number; y: number }
  | { status: "error"; resourceId: string; errorMsg: string; x: number; y: number };

interface TooltipOverlayProps {
  state: TooltipState;
  onRetry?: () => void;
}

export const TooltipOverlay: React.FC<TooltipOverlayProps> = ({
  state,
  onRetry,
}) => {
  if (state.status === "hidden") return null;

  const { x, y } = state;

  // Keep tooltip within viewport
  const style: React.CSSProperties = {
    left: `${Math.min(x + 16, window.innerWidth - 280)}px`,
    top: `${Math.max(y - 8, 8)}px`,
  };

  if (state.status === "loading") {
    return (
      <div className="tooltip-card" style={style}>
        <div className="tooltip-header">EC2 Instance Cost</div>
        <div className="tooltip-row">
          <span className="tooltip-label">Resource</span>
          <span className="tooltip-value">{state.resourceId}</span>
        </div>
        <div className="tooltip-loading">
          <div className="tooltip-spinner" />
          <span>Loading cost data...</span>
        </div>
      </div>
    );
  }

  if (state.status === "empty") {
    return (
      <div className="tooltip-card" style={style}>
        <div className="tooltip-header">EC2 Instance Cost</div>
        <div className="tooltip-row">
          <span className="tooltip-label">Resource</span>
          <span className="tooltip-value">{state.resourceId}</span>
        </div>
        <div className="tooltip-empty">
          No cost data available for this resource.
        </div>
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div className="tooltip-card tooltip-card-error" style={style}>
        <div className="tooltip-header tooltip-header-error">
          <span className="tooltip-error-icon">!</span>
          Failed to load cost data
        </div>
        <div className="tooltip-row">
          <span className="tooltip-label">Resource</span>
          <span className="tooltip-value">{state.resourceId}</span>
        </div>
        <div className="tooltip-error-msg">{state.errorMsg}</div>
        {onRetry && (
          <button className="tooltip-retry-btn" onClick={onRetry}>
            Retry
          </button>
        )}
      </div>
    );
  }

  // status === "loaded"
  const { data } = state;
  const formatCurrency = (amount: number): string => {
    if (amount >= 1000) return `$${amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    return `$${amount.toFixed(2)}`;
  };

  const trendIcon = data.trend >= 0 ? "\u25B2" : "\u25BC"; // ▲ ▼
  const trendClass =
    data.trend >= 0 ? "tooltip-trend-up" : "tooltip-trend-down";

  return (
    <div className="tooltip-card" style={style}>
      <div className="tooltip-header">EC2 Instance Cost</div>

      <div className="tooltip-row">
        <span className="tooltip-label">Resource</span>
        <span className="tooltip-value tooltip-value-mono">{data.resourceId}</span>
      </div>

      {data.instanceType && (
        <div className="tooltip-row">
          <span className="tooltip-label">Type</span>
          <span className="tooltip-value">{data.instanceType}</span>
        </div>
      )}

      <div className="tooltip-divider" />

      <div className="tooltip-row">
        <span className="tooltip-label">Month-to-date</span>
        <span className="tooltip-value tooltip-value-cost">
          {formatCurrency(data.monthToDate)}
        </span>
      </div>

      <div className="tooltip-row">
        <span className="tooltip-label">Daily avg</span>
        <span className="tooltip-value">
          {formatCurrency(data.dailyAverage)}/day
        </span>
      </div>

      {data.trend !== 0 && (
        <div className="tooltip-row">
          <span className="tooltip-label">Trend</span>
          <span className={`tooltip-value ${trendClass}`}>
            {trendIcon} {Math.abs(data.trend).toFixed(1)}% vs last week
          </span>
        </div>
      )}

      <div className="tooltip-row">
        <span className="tooltip-label">Projected</span>
        <span className="tooltip-value">{formatCurrency(data.projected)}</span>
      </div>
    </div>
  );
};
