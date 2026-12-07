# Prompt 2: AWS Account Connection UI

Sent to Claude Code verbatim (from the [PRD](../docs/PRD.md)).

```text
Build the AWS account connection flow for the extension popup:

1. Create AccountConnection.tsx component with two tabs:
   - Tab 1: "IAM Role" - display instructions + input for Role ARN
   - Tab 2: "Access Keys" - inputs for Access Key ID + Secret Access Key

2. When user submits:
   - Encrypt credentials using SubtleCrypto (AES-GCM)
   - Save to chrome.storage.local as { accountId, credentials (encrypted), region, timestamp }
   - Show success toast

3. Create storage.ts helper with functions:
   - saveCredentials(creds)
   - getCredentials() - returns decrypted creds
   - clearCredentials()

Use shadcn/ui for tabs and form components. Style with Tailwind CSS.
```
