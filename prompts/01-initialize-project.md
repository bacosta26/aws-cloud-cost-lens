# Prompt 1: Initialize Project

Sent to Claude Code verbatim (from the [PRD](../docs/PRD.md)).

```text
Create a Chrome extension project using Vite + React + TypeScript with the CRXJS plugin. The project should:

1. Use Manifest V3
2. Include a service worker (background.ts)
3. Include a content script (content.tsx) that injects into https://console.aws.amazon.com/ec2/*
4. Include a popup (Popup.tsx)
5. Use Tailwind CSS for styling
6. Set up these permissions in manifest.json:
   - storage
   - alarms
   - host_permissions for console.aws.amazon.com and ce.us-east-1.amazonaws.com

Generate the complete file structure with placeholder content for each file.
```
