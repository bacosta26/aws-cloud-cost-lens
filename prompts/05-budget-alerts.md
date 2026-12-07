# Prompt 5: Budget Alerts

Sent to Claude Code verbatim (from the [PRD](../docs/PRD.md)).

```text
Implement budget alerts in background.ts:

1. Create chrome alarm: chrome.alarms.create("checkBudget", { periodInMinutes: 240 })
2. On alarm trigger:
   - Fetch current month spend via getCurrentMonthSpend()
   - Get user's budget threshold from chrome.storage.local
   - If spend > 80% threshold:
     - Show browser notification: chrome.notifications.create()
     - Notification text: "You've used 85% of your $500 budget ($425 spent)"
   - If spend > 100%:
     - Update extension badge: chrome.action.setBadgeText({ text: "!" })
     - Set badge color to red: chrome.action.setBadgeBackgroundColor({ color: "#EF4444" })

3. In Popup.tsx, add "Set Budget" section:
   - Number input (validates > 0)
   - Save button → stores to chrome.storage.local
   - Show current budget + % used with progress bar

Test alarm manually with chrome.alarms.get() and trigger immediately.
```
