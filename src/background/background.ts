import type { MessageRequest, MessageResponse } from "@/types";
import {
  initClient,
  isInitialized,
  getCostForDateRange,
  getCurrentMonthSpend,
  testConnection,
} from "./costExplorerClient";
import { getCredentials } from "@/lib/storage";
import { CostExplorerError } from "@/lib/retry";
import { cacheClear } from "@/lib/cache";

console.log("AWS CloudCost Lens: Service worker loaded");

// ---------------------------------------------------------------------------
// On startup, try to restore credentials from storage so the client is ready
// ---------------------------------------------------------------------------
restoreClient();

async function restoreClient(): Promise<void> {
  try {
    const creds = await getCredentials();
    if (creds?.authType === "access-keys" && creds.encryptedAccessKey && creds.encryptedSecretKey) {
      initClient({
        accessKeyId: creds.encryptedAccessKey,
        secretAccessKey: creds.encryptedSecretKey,
        region: creds.region,
        accountId: creds.accountId,
      });
      console.log("AWS CloudCost Lens: Client restored from stored credentials");
    }
  } catch (err) {
    console.warn("AWS CloudCost Lens: Could not restore client", err);
  }
}

// ---------------------------------------------------------------------------
// Message router
// ---------------------------------------------------------------------------
chrome.runtime.onMessage.addListener(
  (
    message: MessageRequest,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: MessageResponse) => void
  ) => {
    handleMessage(message)
      .then(sendResponse)
      .catch((error) => {
        const msg =
          error instanceof CostExplorerError
            ? error.message
            : String(error);
        sendResponse({ success: false, error: msg });
      });

    return true; // Keep message channel open for async response
  }
);

async function handleMessage(message: MessageRequest): Promise<MessageResponse> {
  switch (message.action) {
    case "testConnection":
      return handleTestConnection(message);
    case "getCurrentMonthSpend":
      return handleGetCurrentMonthSpend(message.bypassCache);
    case "getCostForInstance":
      return handleGetCostForInstance();
    case "getCostByService":
      return handleGetCostByService();
    case "checkBudgetNow":
      await checkBudgetThreshold();
      return { success: true };
    case "clearCache":
      await cacheClear();
      return { success: true };
    default:
      return { success: false, error: "Unknown action" };
  }
}

// ---------------------------------------------------------------------------
// Handlers
// ---------------------------------------------------------------------------

async function handleTestConnection(message: MessageRequest): Promise<MessageResponse> {
  // The popup sends credentials in the message so we can init + test before saving
  if (message.accessKeyId && message.secretAccessKey) {
    initClient({
      accessKeyId: message.accessKeyId,
      secretAccessKey: message.secretAccessKey,
      region: message.region ?? "us-east-1",
      accountId: message.accountId,
    });
  } else if (!isInitialized()) {
    // Try restoring from storage
    await restoreClient();
    if (!isInitialized()) {
      return { success: false, error: "No credentials available. Please connect your AWS account." };
    }
  }

  await testConnection();
  return { success: true };
}

async function handleGetCurrentMonthSpend(bypassCache = false): Promise<MessageResponse> {
  await ensureClient();
  const data = await getCurrentMonthSpend(bypassCache);
  console.log("[CloudCost] getCurrentMonthSpend result:", JSON.stringify({
    totalCost: data.totalCost,
    dailyAverage: data.dailyAverage,
    projected: data.projected,
    services: data.services,
    bypassCache,
  }));
  return { success: true, data };
}

async function handleGetCostForInstance(): Promise<MessageResponse> {
  await ensureClient();
  // For now, return current month data. Per-resource filtering comes in Phase 4.
  const data = await getCurrentMonthSpend();
  return { success: true, data };
}

async function handleGetCostByService(): Promise<MessageResponse> {
  await ensureClient();
  const now = new Date();
  const sevenDaysAgo = new Date(now.getTime() - 7 * 86_400_000);
  const start = formatDate(sevenDaysAgo);
  const end = formatDate(now);
  const data = await getCostForDateRange(start, end);
  return { success: true, data };
}

async function ensureClient(): Promise<void> {
  if (!isInitialized()) {
    await restoreClient();
    if (!isInitialized()) {
      throw new CostExplorerError(
        "No AWS account connected. Go to the Connect tab to set up your credentials.",
        "AUTH_ERROR"
      );
    }
  }
}

// ---------------------------------------------------------------------------
// Budget check alarm
// ---------------------------------------------------------------------------
chrome.alarms.create("checkBudget", { periodInMinutes: 240 });

chrome.alarms.onAlarm.addListener(async (alarm) => {
  if (alarm.name === "checkBudget") {
    await checkBudgetThreshold();
  }
});

async function checkBudgetThreshold(): Promise<void> {
  const result = await chrome.storage.local.get(["budget"]);
  if (!result.budget?.enabled) return;

  try {
    await ensureClient();
    const data = await getCurrentMonthSpend();

    const budget = result.budget.monthlyBudget as number;
    const threshold = (result.budget.alertThreshold as number) / 100;
    const percentUsed = data.totalCost / budget;

    if (percentUsed >= 1) {
      // Over budget
      chrome.action.setBadgeText({ text: "!" });
      chrome.action.setBadgeBackgroundColor({ color: "#EF4444" });
      chrome.notifications.create("budget-exceeded", {
        type: "basic",
        iconUrl: "src/assets/icon-128.png",
        title: "Budget Exceeded!",
        message: `You've spent $${data.totalCost.toFixed(2)} of your $${budget} monthly budget.`,
      });
    } else if (percentUsed >= threshold) {
      // Approaching budget
      chrome.action.setBadgeText({ text: `${Math.round(percentUsed * 100)}%` });
      chrome.action.setBadgeBackgroundColor({ color: "#F59E0B" });
      chrome.notifications.create("budget-warning", {
        type: "basic",
        iconUrl: "src/assets/icon-128.png",
        title: "Budget Alert",
        message: `You've used ${Math.round(percentUsed * 100)}% of your $${budget} budget ($${data.totalCost.toFixed(2)} spent).`,
      });
    } else {
      chrome.action.setBadgeText({ text: "" });
    }
  } catch (err) {
    console.warn("AWS CloudCost Lens: Budget check failed", err);
  }
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}
