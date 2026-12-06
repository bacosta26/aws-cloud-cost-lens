import ReactDOM from "react-dom/client";
import { TooltipOverlay, type TooltipState } from "./TooltipOverlay";
import { parseEC2Row } from "./resourceParsers";
import type { TooltipData } from "@/types";

console.log("AWS CloudCost Lens: Content script loaded on EC2 dashboard");

// ---------------------------------------------------------------------------
// State
// ---------------------------------------------------------------------------
let tooltipRoot: ReactDOM.Root | null = null;
let hoverTimeout: ReturnType<typeof setTimeout> | null = null;
let hideTimeout: ReturnType<typeof setTimeout> | null = null;
let currentState: TooltipState = { status: "hidden" };

// Track the last fetched resource so we can offer retry
let lastFetchContext: { instanceId: string; x: number; y: number } | null = null;

// ---------------------------------------------------------------------------
// EC2 instance table selectors — AWS Console uses multiple patterns
// ---------------------------------------------------------------------------
const TABLE_SELECTORS = [
  '[data-testid="instances-table"] tbody tr',
  'table[class*="instances"] tbody tr',
  '[class*="table"] tbody tr[data-rowindex]',
  "table tbody tr",
].join(", ");

// ---------------------------------------------------------------------------
// Bootstrap
// ---------------------------------------------------------------------------
function init() {
  createTooltipContainer();
  observeAndAttachListeners();
}

/** Create a Shadow DOM host for the tooltip so AWS Console CSS can't interfere. */
function createTooltipContainer() {
  // Avoid duplicates on SPA navigations
  const existing = document.getElementById("cloudcost-lens-tooltip-host");
  if (existing) existing.remove();

  const host = document.createElement("div");
  host.id = "cloudcost-lens-tooltip-host";
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: "open" });

  const style = document.createElement("style");
  style.textContent = getTooltipStyles();
  shadow.appendChild(style);

  const mount = document.createElement("div");
  mount.id = "cloudcost-lens-tooltip-mount";
  shadow.appendChild(mount);

  tooltipRoot = ReactDOM.createRoot(mount);
  render({ status: "hidden" });
}

/**
 * Use a MutationObserver to attach hover listeners to EC2 instance table rows.
 * The AWS Console is an SPA — the table can load/re-render at any time.
 */
function observeAndAttachListeners() {
  const attach = () => {
    const rows = document.querySelectorAll(TABLE_SELECTORS);
    rows.forEach((row) => {
      if (row.getAttribute("data-cloudcost-attached")) return;
      row.setAttribute("data-cloudcost-attached", "true");
      attachRowListeners(row as HTMLElement);
    });
  };

  // Observe for dynamically added rows
  const observer = new MutationObserver(attach);
  observer.observe(document.body, { childList: true, subtree: true });

  // Also attach immediately for any rows already in the DOM
  attach();
}

// ---------------------------------------------------------------------------
// Hover listeners
// ---------------------------------------------------------------------------
function attachRowListeners(row: HTMLElement) {
  row.addEventListener("mouseenter", (e: MouseEvent) => {
    // Cancel any pending hide
    if (hideTimeout) {
      clearTimeout(hideTimeout);
      hideTimeout = null;
    }
    // Cancel any pending hover-to-show
    if (hoverTimeout) {
      clearTimeout(hoverTimeout);
    }

    // 500ms debounce before showing tooltip
    hoverTimeout = setTimeout(() => {
      const parsed = parseEC2Row(row);
      if (parsed) {
        fetchAndShowTooltip(parsed.id, e.pageX, e.pageY, parsed.instanceType);
      }
    }, 500);
  });

  // Track mouse movement within the row so tooltip follows the cursor
  row.addEventListener("mousemove", (e: MouseEvent) => {
    if (currentState.status === "loaded" || currentState.status === "loading") {
      render({ ...currentState, x: e.pageX, y: e.pageY });
    }
  });

  row.addEventListener("mouseleave", () => {
    // Cancel pending show
    if (hoverTimeout) {
      clearTimeout(hoverTimeout);
      hoverTimeout = null;
    }
    // Delay hide by 200ms so the tooltip doesn't flicker between rows
    hideTimeout = setTimeout(() => {
      render({ status: "hidden" });
    }, 200);
  });
}

// ---------------------------------------------------------------------------
// Data fetching
// ---------------------------------------------------------------------------
async function fetchAndShowTooltip(
  instanceId: string,
  x: number,
  y: number,
  instanceType?: string
) {
  lastFetchContext = { instanceId, x, y };

  // Show loading state immediately
  render({ status: "loading", resourceId: instanceId, x, y });

  try {
    const response = await chrome.runtime.sendMessage({
      action: "getCostForInstance",
      instanceId,
    });

    // User may have moved away while we were fetching
    if (currentState.status === "hidden") return;

    if (!response?.success) {
      render({
        status: "error",
        resourceId: instanceId,
        errorMsg: response?.error ?? "Unknown error",
        x,
        y,
      });
      return;
    }

    const data = response.data;
    if (!data || data.totalCost === 0) {
      render({ status: "empty", resourceId: instanceId, x, y });
      return;
    }

    const tooltipData: TooltipData = {
      resourceId: instanceId,
      resourceType: "EC2 Instance",
      monthToDate: data.totalCost,
      dailyAverage: data.dailyAverage,
      trend: 0, // Per-resource trends come in a later phase
      projected: data.projected,
      instanceType,
    };

    render({ status: "loaded", data: tooltipData, x, y });
  } catch (error) {
    if (currentState.status === "hidden") return;
    render({
      status: "error",
      resourceId: instanceId,
      errorMsg: error instanceof Error ? error.message : "Network error",
      x,
      y,
    });
  }
}

function handleRetry() {
  if (lastFetchContext) {
    const { instanceId, x, y } = lastFetchContext;
    fetchAndShowTooltip(instanceId, x, y);
  }
}

// ---------------------------------------------------------------------------
// Rendering
// ---------------------------------------------------------------------------
function render(state: TooltipState) {
  currentState = state;
  tooltipRoot?.render(
    <TooltipOverlay state={state} onRetry={handleRetry} />
  );
}

// ---------------------------------------------------------------------------
// Shadow DOM styles
// ---------------------------------------------------------------------------
function getTooltipStyles(): string {
  return `
    * { box-sizing: border-box; }

    .tooltip-card {
      position: fixed;
      z-index: 2147483647;
      background: #1e293b;
      color: #f1f5f9;
      border: 1px solid #334155;
      border-radius: 8px;
      padding: 12px 16px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      font-size: 13px;
      line-height: 1.5;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
      min-width: 260px;
      max-width: 320px;
      pointer-events: none;
      animation: tooltip-fade-in 0.15s ease-out;
    }
    .tooltip-card-error {
      border-color: #7f1d1d;
      pointer-events: auto;
    }

    @keyframes tooltip-fade-in {
      from { opacity: 0; transform: translateY(4px); }
      to   { opacity: 1; transform: translateY(0); }
    }

    .tooltip-header {
      font-weight: 600;
      font-size: 13px;
      margin-bottom: 8px;
      color: #38bdf8;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .tooltip-header-error { color: #f87171; }
    .tooltip-error-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 18px; height: 18px;
      border-radius: 50%;
      background: #7f1d1d;
      color: #fca5a5;
      font-size: 11px;
      font-weight: 700;
      flex-shrink: 0;
    }

    .tooltip-row {
      display: flex;
      justify-content: space-between;
      padding: 2px 0;
      gap: 12px;
    }
    .tooltip-label { color: #94a3b8; white-space: nowrap; }
    .tooltip-value { font-weight: 500; text-align: right; }
    .tooltip-value-mono { font-family: 'SF Mono', Menlo, monospace; font-size: 12px; }
    .tooltip-value-cost { color: #38bdf8; font-size: 14px; font-weight: 600; }

    .tooltip-divider {
      height: 1px;
      background: #334155;
      margin: 6px 0;
    }

    .tooltip-trend-up { color: #f87171; }
    .tooltip-trend-down { color: #4ade80; }

    .tooltip-loading {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 8px 0 2px;
      color: #94a3b8;
    }
    .tooltip-spinner {
      width: 14px; height: 14px;
      border: 2px solid #334155;
      border-top-color: #38bdf8;
      border-radius: 50%;
      animation: tooltip-spin 0.6s linear infinite;
    }
    @keyframes tooltip-spin {
      to { transform: rotate(360deg); }
    }

    .tooltip-empty {
      padding: 8px 0 2px;
      color: #64748b;
      font-style: italic;
      font-size: 12px;
    }

    .tooltip-error-msg {
      padding: 4px 0;
      color: #fca5a5;
      font-size: 12px;
    }
    .tooltip-retry-btn {
      margin-top: 6px;
      padding: 4px 12px;
      background: #334155;
      color: #f1f5f9;
      border: 1px solid #475569;
      border-radius: 4px;
      font-size: 12px;
      cursor: pointer;
      transition: background 0.15s;
    }
    .tooltip-retry-btn:hover { background: #475569; }
  `;
}

// ---------------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------------
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init);
} else {
  init();
}
