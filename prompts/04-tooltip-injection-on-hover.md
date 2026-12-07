# Prompt 4: Tooltip Injection on Hover

Sent to Claude Code verbatim (from the [PRD](../docs/PRD.md)).

```text
Implement hover tooltip for EC2 instances in content.tsx:

1. Query AWS Console DOM for EC2 instance table rows (selector: `table[data-testid="instances-table"] tbody tr`)
2. Add mouseenter listener (debounced 500ms)
3. On hover:
   - Extract instance ID from row (parse <td> text)
   - Send message to service worker: chrome.runtime.sendMessage({ action: "getCostForInstance", instanceId })
   - Service worker responds with cost data
4. Render TooltipOverlay.tsx component:
   - Use Shadow DOM (attachShadow) to prevent CSS conflicts
   - Position tooltip next to mouse cursor (absolute positioning)
   - Show: month-to-date cost, daily average, trend (↑/↓ %), projected cost
   - Style with Tailwind inside Shadow DOM (inject styles into shadow root)
5. Hide tooltip on mouseleave after 200ms

Handle edge cases:
- If cost data unavailable, show "No cost data available"
- If API call fails, show error icon with retry button
```
