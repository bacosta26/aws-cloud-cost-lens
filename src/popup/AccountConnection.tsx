import { useState } from "react";
import { toast } from "sonner";
import { Shield, Loader2 } from "lucide-react";
import { StoredCredentials } from "@/types";
import { saveCredentials } from "@/lib/storage";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface AccountConnectionProps {
  onSuccess: (credentials: StoredCredentials) => void;
}

const AWS_REGIONS = [
  { value: "us-east-1", label: "US East (N. Virginia)" },
  { value: "us-east-2", label: "US East (Ohio)" },
  { value: "us-west-1", label: "US West (N. California)" },
  { value: "us-west-2", label: "US West (Oregon)" },
  { value: "eu-west-1", label: "EU (Ireland)" },
  { value: "eu-central-1", label: "EU (Frankfurt)" },
  { value: "ap-southeast-1", label: "Asia Pacific (Singapore)" },
  { value: "ap-northeast-1", label: "Asia Pacific (Tokyo)" },
] as const;

export const AccountConnection: React.FC<AccountConnectionProps> = ({
  onSuccess,
}) => {
  const [accessKeyId, setAccessKeyId] = useState("");
  const [secretAccessKey, setSecretAccessKey] = useState("");
  const [region, setRegion] = useState("us-east-1");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateInputs = (): string | null => {
    if (!accessKeyId.trim()) return "Please enter an Access Key ID";
    if (!accessKeyId.trim().startsWith("AKIA"))
      return "Access Key ID should start with AKIA";
    if (!secretAccessKey.trim()) return "Please enter a Secret Access Key";
    return null;
  };

  const handleConnect = async () => {
    const validationError = validateInputs();
    if (validationError) {
      toast.error(validationError);
      return;
    }

    setIsSubmitting(true);

    try {
      // Build credentials object (plaintext — storage.ts encrypts before persisting)
      const credentials: StoredCredentials = {
        accountId: "",
        region,
        authType: "access-keys",
        connectedAt: Date.now(),
        encryptedAccessKey: accessKeyId.trim(),
        encryptedSecretKey: secretAccessKey.trim(),
      };

      // Test the connection via background service worker.
      // Send plaintext credentials so the SW can init the SDK client and validate
      // them with a real API call before we persist encrypted copies.
      const testMessage: Record<string, string> = {
        action: "testConnection",
        region,
        accessKeyId: accessKeyId.trim(),
        secretAccessKey: secretAccessKey.trim(),
      };
      const response = await chrome.runtime.sendMessage(testMessage);

      if (!response?.success) {
        throw new Error(response?.error ?? "Connection test failed");
      }

      // Persist with encryption
      await saveCredentials(credentials);

      toast.success("AWS account connected successfully!");
      onSuccess(credentials);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Failed to connect account"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div>
      <h2 className="text-base font-medium text-slate-200 mb-3">
        Connect AWS Account
      </h2>

      {/* IAM role auth is not implemented yet: only access keys are offered. */}
      <div className="space-y-3">
        <div className="bg-slate-800 rounded-lg p-3 text-xs text-slate-400">
          <p className="font-medium text-slate-300 mb-1.5">
            Use a dedicated, read-only IAM user:
          </p>
          <p>
            Grant only{" "}
            <code className="text-sky-400 bg-slate-700 px-1 py-0.5 rounded">
              ce:GetCostAndUsage
            </code>{" "}
            and{" "}
            <code className="text-sky-400 bg-slate-700 px-1 py-0.5 rounded">
              ce:GetCostForecast
            </code>
            . Never use admin or root keys.
          </p>
        </div>
        <div className="bg-amber-900/30 border border-amber-700/50 rounded-lg p-3 text-xs text-amber-300 flex items-start gap-2">
          <Shield className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>
            Keys are stored only in this browser and are sent only to AWS.
          </span>
        </div>
        <Input
          label="Access Key ID"
          value={accessKeyId}
          onChange={(e) => setAccessKeyId(e.target.value)}
          placeholder="AKIAIOSFODNN7EXAMPLE"
        />
        <Input
          label="Secret Access Key"
          type="password"
          value={secretAccessKey}
          onChange={(e) => setSecretAccessKey(e.target.value)}
          placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
        />
      </div>

      {/* Region selector */}
      <div className="mt-3 space-y-1">
        <label htmlFor="region" className="text-xs text-slate-400">
          Region
        </label>
        <select
          id="region"
          value={region}
          onChange={(e) => setRegion(e.target.value)}
          className="flex h-9 w-full rounded-md border border-slate-600 bg-slate-800 px-3 py-1 text-sm text-white shadow-sm focus-visible:outline-none focus-visible:border-sky-500 focus-visible:ring-1 focus-visible:ring-sky-500"
        >
          {AWS_REGIONS.map((r) => (
            <option key={r.value} value={r.value}>
              {r.label}
            </option>
          ))}
        </select>
      </div>

      {/* Connect button */}
      <Button
        size="full"
        className="mt-4"
        onClick={handleConnect}
        disabled={isSubmitting}
      >
        {isSubmitting ? (
          <>
            <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            Testing connection...
          </>
        ) : (
          "Connect Account"
        )}
      </Button>
    </div>
  );
};
