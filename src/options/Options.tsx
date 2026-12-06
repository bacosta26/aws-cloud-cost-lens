import React from "react";

export const Options: React.FC = () => {
  return (
    <div className="max-w-xl mx-auto p-8 bg-slate-900 text-slate-100 min-h-screen">
      <h1 className="text-2xl font-bold text-sky-400 mb-6">
        AWS CloudCost Lens Settings
      </h1>

      <div className="bg-slate-800 rounded-lg p-6">
        <h2 className="text-lg font-medium text-slate-200 mb-2">
          Advanced Settings
        </h2>
        <p className="text-sm text-slate-400">
          Advanced configuration options will be available in future releases.
        </p>
      </div>
    </div>
  );
};
