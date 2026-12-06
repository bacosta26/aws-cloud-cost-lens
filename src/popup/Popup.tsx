import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import { LayoutDashboard, Link, Wallet } from "lucide-react";
import { AccountConnection } from "./AccountConnection";
import { BudgetSettings } from "./BudgetSettings";
import { StoredCredentials } from "@/types";
import { cn } from "@/lib/utils";

type Tab = "dashboard" | "connect" | "budget";

const NAV_TABS: { key: Tab; label: string; icon: typeof LayoutDashboard }[] = [
  { key: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { key: "connect", label: "Connect", icon: Link },
  { key: "budget", label: "Budget", icon: Wallet },
];

export const Popup: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [isConnected, setIsConnected] = useState(false);
  const [_credentials, setCredentials] = useState<StoredCredentials | null>(
    null
  );

  useEffect(() => {
    chrome.storage.local.get(["awsCredentials"], (result) => {
      if (result.awsCredentials) {
        setIsConnected(true);
        setCredentials(result.awsCredentials);
      }
    });
  }, []);

  const handleConnectionSuccess = (creds: StoredCredentials) => {
    setIsConnected(true);
    setCredentials(creds);
    setActiveTab("dashboard");
  };

  return (
    <div className="w-[380px] min-h-[480px] bg-slate-900 text-slate-100">
      <Toaster
        theme="dark"
        position="top-center"
        toastOptions={{
          style: {
            background: "#1e293b",
            border: "1px solid #334155",
            color: "#f1f5f9",
          },
        }}
      />

      {/* Header */}
      <div className="bg-slate-800 px-4 py-3 border-b border-slate-700">
        <h1 className="text-lg font-semibold text-sky-400">
          AWS CloudCost Lens
        </h1>
        <p className="text-xs text-slate-400">
          Real-time cloud cost visibility
        </p>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-slate-700">
        {NAV_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              className={cn(
                "flex-1 flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium transition-colors",
                activeTab === tab.key
                  ? "text-sky-400 border-b-2 border-sky-400"
                  : "text-slate-400 hover:text-slate-200"
              )}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="p-4">
        {activeTab === "dashboard" && (
          <DashboardTab isConnected={isConnected} />
        )}
        {activeTab === "connect" && (
          <AccountConnection onSuccess={handleConnectionSuccess} />
        )}
        {activeTab === "budget" && <BudgetSettings />}
      </div>
    </div>
  );
};

const DashboardTab: React.FC<{ isConnected: boolean }> = ({ isConnected }) => {
  if (!isConnected) {
    return (
      <div className="text-center py-12">
        <div className="text-4xl mb-3">&#9729;</div>
        <h2 className="text-lg font-medium text-slate-200 mb-2">
          No AWS Account Connected
        </h2>
        <p className="text-sm text-slate-400 mb-4">
          Connect your AWS account to see cost data here.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Total spend card */}
      <div className="bg-slate-800 rounded-lg p-4 mb-4">
        <p className="text-xs text-slate-400 uppercase tracking-wide mb-1">
          Last 7 Days Total
        </p>
        <p className="text-3xl font-bold text-white">$0.00</p>
        <p className="text-xs text-slate-400 mt-1">Daily avg: $0.00/day</p>
      </div>

      {/* Top services placeholder */}
      <div className="bg-slate-800 rounded-lg p-4">
        <h3 className="text-sm font-medium text-slate-300 mb-3">
          Top Services
        </h3>
        <p className="text-sm text-slate-500 italic">
          Cost data will appear here once the API integration is complete.
        </p>
      </div>
    </div>
  );
};
