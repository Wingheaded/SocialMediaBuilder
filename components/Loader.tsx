
import React from 'react';

export const Loader: React.FC = () => {
  return (
    <div className="bg-[var(--card-background-color)] rounded-lg border border-gray-800 overflow-hidden animate-fade-in">
      <div className="p-4 border-b border-gray-800 bg-gray-900/40 flex items-center justify-between">
        <div className="h-4 w-40 bg-gray-700/70 rounded-md animate-pulse" />
        <div className="h-8 w-28 bg-[var(--primary-color)]/20 rounded-md animate-pulse" />
      </div>

      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="h-12 w-12 bg-gray-700/70 rounded-lg animate-pulse" />
          <div className="space-y-2">
            <div className="h-3 w-28 bg-gray-700/70 rounded-md animate-pulse" />
            <div className="h-3 w-20 bg-gray-800 rounded-md animate-pulse" />
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <div className="h-3 w-full bg-gray-800 rounded-md animate-pulse" />
          <div className="h-3 w-[92%] bg-gray-800 rounded-md animate-pulse" />
          <div className="h-3 w-[88%] bg-gray-800 rounded-md animate-pulse" />
          <div className="h-3 w-[80%] bg-gray-800 rounded-md animate-pulse" />
        </div>

        <div className="pt-2 flex items-center justify-between">
          <div className="h-8 w-44 bg-gray-800 rounded-md animate-pulse" />
          <p className="text-sm text-gray-400">A gerar publicacao...</p>
        </div>
      </div>
    </div>
  );
};
