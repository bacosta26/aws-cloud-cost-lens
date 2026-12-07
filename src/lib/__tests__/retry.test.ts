import { describe, it, expect, vi } from "vitest";
import { withRetry, CostExplorerError } from "../retry";

/** Build an error shaped like an AWS SDK v3 service exception. */
function awsError(name: string, message: string): Error {
  const err = new Error(message);
  err.name = name;
  return err;
}

describe("withRetry", () => {
  it("returns the result once the call succeeds", async () => {
    const fn = vi.fn().mockRejectedValueOnce(new Error("socket hang up")).mockResolvedValue("ok");
    await expect(withRetry(fn, 3, 0)).resolves.toBe("ok");
    expect(fn).toHaveBeenCalledTimes(2);
  });

  it("gives up after maxRetries + 1 attempts with NETWORK_ERROR", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("socket hang up"));
    await expect(withRetry(fn, 2, 0)).rejects.toMatchObject({ code: "NETWORK_ERROR" });
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("does not retry AccessDenied and reports AUTH_ERROR", async () => {
    const fn = vi.fn().mockRejectedValue(
      awsError(
        "AccessDeniedException",
        "User: arn:aws:iam::123456789012:user/x is not authorized to perform: ce:GetCostAndUsage"
      )
    );
    await expect(withRetry(fn, 3, 0)).rejects.toMatchObject({ code: "AUTH_ERROR" });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("does not retry an invalid access key and reports AUTH_ERROR", async () => {
    // What Cost Explorer actually returns for a bad access key ID
    const fn = vi.fn().mockRejectedValue(
      awsError("UnrecognizedClientException", "The security token included in the request is invalid.")
    );
    await expect(withRetry(fn, 3, 0)).rejects.toMatchObject({ code: "AUTH_ERROR" });
    expect(fn).toHaveBeenCalledTimes(1);
  });

  it("maps Cost Explorer rate limiting to RATE_LIMIT", async () => {
    // Cost Explorer signals throttling with LimitExceededException
    const fn = vi.fn().mockRejectedValue(awsError("LimitExceededException", "Rate exceeded"));
    await expect(withRetry(fn, 1, 0)).rejects.toMatchObject({ code: "RATE_LIMIT" });
  });

  it("throws CostExplorerError instances", async () => {
    const fn = vi.fn().mockRejectedValue(new Error("boom"));
    await expect(withRetry(fn, 0, 0)).rejects.toBeInstanceOf(CostExplorerError);
  });
});

describe("withRetry error classification", () => {
  it("retries rate limits before giving up", async () => {
    const fn = vi.fn().mockRejectedValue(
      Object.assign(new Error("Rate exceeded"), { name: "LimitExceededException" })
    );
    await expect(withRetry(fn, 2, 0)).rejects.toMatchObject({ code: "RATE_LIMIT" });
    expect(fn).toHaveBeenCalledTimes(3);
  });

  it("recovers when a rate-limited call later succeeds", async () => {
    const fn = vi
      .fn()
      .mockRejectedValueOnce(Object.assign(new Error("Rate exceeded"), { name: "LimitExceededException" }))
      .mockResolvedValue(42);
    await expect(withRetry(fn, 2, 0)).resolves.toBe(42);
  });

  it("treats a bad secret key as an auth error", async () => {
    const fn = vi.fn().mockRejectedValue(
      Object.assign(new Error("The request signature we calculated does not match the signature you provided."), {
        name: "InvalidSignatureException",
      })
    );
    await expect(withRetry(fn, 3, 0)).rejects.toMatchObject({ code: "AUTH_ERROR" });
    expect(fn).toHaveBeenCalledTimes(1);
  });
});
