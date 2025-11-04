import React from 'react';
import { InspirationSource } from '../types';
import { RefreshIcon } from './icons';

interface InspirationSourcesProps {
  sources: InspirationSource[];
  onGenerateFromSource: (url: string) => void;
  isLoading: boolean;
  onRandomize: () => void;
}

export const InspirationSources: React.FC<InspirationSourcesProps> = ({ sources, onGenerateFromSource, isLoading, onRandomize }) => {
  return (
    <div className="my-8">
      <div className="text-center mb-4">
        <h2 className="text-xl font-bold text-gray-300 mb-2">Inspire-se com estas fontes</h2>
        <button
          onClick={onRandomize}
          disabled={isLoading}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-full transition-colors bg-gray-800/60 text-gray-300 hover:bg-gray-700/80 hover:text-[#b5a068] disabled:opacity-50 disabled:cursor-not-allowed"
          aria-label="Novas sugestões"
        >
          <RefreshIcon className="w-4 h-4" />
          <span>Novas Sugestões</span>
        </button>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 gap-4">
        {sources.map((source, index) => (
          <button
            key={`${source.url}-${index}`}
            onClick={() => onGenerateFromSource(source.url)}
            disabled={isLoading}
            className="group text-left p-4 bg-[#191919] rounded-lg border border-gray-800 hover:bg-gray-800/50 hover:border-[#b5a068] transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-[#191919] disabled:hover:border-gray-800"
          >
            <p className="font-bold text-gray-200 group-hover:text-[#b5a068] transition-colors">{source.title}</p>
            <p className="text-sm text-gray-500 mt-1">{source.publication}</p>
          </button>
        ))}
      </div>
    </div>
  );
};
