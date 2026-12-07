// AWS error codes (err.name in SDK v3) that will never succeed on retry.
const AUTH_ERROR_CODES = new Set([
  "UnrecognizedClientException", // bad access key ID
  "InvalidClientTokenId",
  "InvalidSignatureException", // bad secret key
  "SignatureDoesNotMatch",
  "AccessDeniedException", // missing ce:* permission
  "ExpiredTokenException",
]);

// AWS error codes that mean "slow down". Cost Explorer uses LimitExceededException.
const RATE_LIMIT_CODES = new Set([
  "LimitExceededException",
  "ThrottlingException",
  "TooManyRequestsException",
  "RequestLimitExceeded",
]);

function isAuthError(err: Error): boolean {
  if (AUTH_ERROR_CODES.has(err.name)) return true;
  // Fallback for errors that don't carry an AWS error code
  const message = err.message.toLowerCase();
  return message.includes("not authorized") || message.includes("security token");
}

function isRateLimitError(err: Error): boolean {
  return RATE_LIMIT_CODES.has(err.name) || /throttl|rate exceeded/i.test(err.message);
}

/**
 * Retry a function with exponential backoff.
 *
 * Errors are classified by AWS error code (err.name), not message text:
 * auth errors fail immediately, rate limits and transient errors are retried.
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
      if (isAuthError(lastError)) {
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

  if (lastError && isRateLimitError(lastError)) {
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
