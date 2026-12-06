/**
 * Retry a function with exponential backoff.
 *
 * @param fn        The async function to attempt
 * @param maxRetries Maximum number of retries (default 3)
 * @param baseDelay  Initial delay in ms (default 1000, doubles each retry)
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelay = 1000
): Promise<T> {
  let lastError: Error | undefined;

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));

      // Don't retry on auth/permission errors — they won't resolve on retry
      const message = lastError.message.toLowerCase();
      if (
        message.includes("invalidclienttokenid") ||
        message.includes("signaturedoesnotmatch") ||
        message.includes("accessdenied") ||
        message.includes("not authorized")
      ) {
        throw new CostExplorerError(
          "Invalid AWS credentials. Please check your access keys or IAM role permissions.",
          "AUTH_ERROR"
        );
      }

      if (attempt < maxRetries) {
        const delay = baseDelay * Math.pow(2, attempt);
        const jitter = delay * 0.5 * Math.random();
        await sleep(delay + jitter);
      }
    }
  }

  // Rate limit errors get a specific message
  if (lastError?.message.toLowerCase().includes("throttl")) {
    throw new CostExplorerError(
      "AWS API rate limit exceeded. Please try again in a few minutes.",
      "RATE_LIMIT"
    );
  }

  throw new CostExplorerError(
    `Request failed after ${maxRetries + 1} attempts: ${lastError?.message ?? "Unknown error"}`,
    "NETWORK_ERROR"
  );
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export type ErrorCode = "AUTH_ERROR" | "RATE_LIMIT" | "NETWORK_ERROR" | "UNKNOWN";

export class CostExplorerError extends Error {
  code: ErrorCode;
  constructor(message: string, code: ErrorCode) {
    super(message);
    this.name = "CostExplorerError";
    this.code = code;
  }
}
