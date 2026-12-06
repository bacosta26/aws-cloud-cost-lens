/** Cost data returned by the background service worker */
export interface CostData {
  totalCost: number;
  services: ServiceCost[];
  dailyAverage: number;
  projected: number;
}

export interface ServiceCost {
  name: string;
  cost: number;
}

/** Messages sent between content script, popup, and service worker */
export interface MessageRequest {
  action:
    | "getCostForInstance"
    | "getCurrentMonthSpend"
    | "getCostByService"
    | "testConnection"
    | "checkBudgetNow"
    | "clearCache";
  instanceId?: string;
  startDate?: string;
  endDate?: string;
  // Used by testConnection to pass credentials before they're saved
  accessKeyId?: string;
  secretAccessKey?: string;
  region?: string;
  accountId?: string;
  // Skip the IndexedDB cache and force a fresh API call
  bypassCache?: boolean;
}

export interface MessageResponse {
  success: boolean;
  data?: CostData;
  error?: string;
}

/** Stored AWS credentials */
export interface StoredCredentials {
  accountId: string;
  region: string;
  authType: "iam-role" | "access-keys";
  roleArn?: string;
  encryptedAccessKey?: string;
  encryptedSecretKey?: string;
  connectedAt: number;
}

/** Budget configuration */
export interface BudgetConfig {
  monthlyBudget: number;
  alertThreshold: number; // percentage (e.g., 80 for 80%)
  enabled: boolean;
}

/** Tooltip data displayed on hover */
export interface TooltipData {
  resourceId: string;
  resourceType: string;
  monthToDate: number;
  dailyAverage: number;
  trend: number; // percentage change vs last week
  projected: number;
  instanceType?: string;
  region?: string;
}
