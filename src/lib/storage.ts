import { StoredCredentials, BudgetConfig } from "@/types";
import { encrypt, decrypt } from "./encryption";

const CREDENTIALS_KEY = "awsCredentials";
const BUDGET_KEY = "budget";

/** Shape of what gets persisted — sensitive fields are encrypted strings. */
interface PersistedCredentials {
  accountId: string;
  region: string;
  authType: "iam-role" | "access-keys";
  roleArn?: string;
  encryptedAccessKey?: string;
  encryptedSecretKey?: string;
  connectedAt: number;
}

/**
 * Save AWS credentials to Chrome local storage.
 * Access keys are encrypted with AES-GCM before persisting.
 */
export async function saveCredentials(
  credentials: StoredCredentials
): Promise<void> {
  const toStore: PersistedCredentials = {
    accountId: credentials.accountId,
    region: credentials.region,
    authType: credentials.authType,
    connectedAt: credentials.connectedAt,
  };

  if (credentials.authType === "iam-role") {
    toStore.roleArn = credentials.roleArn;
  } else {
    if (credentials.encryptedAccessKey) {
      toStore.encryptedAccessKey = await encrypt(credentials.encryptedAccessKey);
    }
    if (credentials.encryptedSecretKey) {
      toStore.encryptedSecretKey = await encrypt(credentials.encryptedSecretKey);
    }
  }

  await chrome.storage.local.set({ [CREDENTIALS_KEY]: toStore });
}

/**
 * Retrieve stored AWS credentials with sensitive fields decrypted.
 */
export async function getCredentials(): Promise<StoredCredentials | null> {
  const result = await chrome.storage.local.get([CREDENTIALS_KEY]);
  const stored: PersistedCredentials | undefined = result[CREDENTIALS_KEY];
  if (!stored) return null;

  const creds: StoredCredentials = {
    accountId: stored.accountId,
    region: stored.region,
    authType: stored.authType,
    connectedAt: stored.connectedAt,
  };

  if (stored.authType === "iam-role") {
    creds.roleArn = stored.roleArn;
  } else {
    if (stored.encryptedAccessKey) {
      creds.encryptedAccessKey = await decrypt(stored.encryptedAccessKey);
    }
    if (stored.encryptedSecretKey) {
      creds.encryptedSecretKey = await decrypt(stored.encryptedSecretKey);
    }
  }

  return creds;
}

/** Remove stored AWS credentials and the encryption key. */
export async function clearCredentials(): Promise<void> {
  await chrome.storage.local.remove([CREDENTIALS_KEY, "_encKey"]);
}

/** Save budget configuration. */
export async function saveBudget(config: BudgetConfig): Promise<void> {
  await chrome.storage.local.set({ [BUDGET_KEY]: config });
}

/** Retrieve budget configuration. */
export async function getBudget(): Promise<BudgetConfig | null> {
  const result = await chrome.storage.local.get([BUDGET_KEY]);
  return result[BUDGET_KEY] ?? null;
}
