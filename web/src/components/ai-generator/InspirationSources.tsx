
import React from 'react';
import type { InspirationSource } from './types';
import { RefreshIcon } from './icons';

interface InspirationSourcesProps {
  sources: InspirationSource[];
  onGenerateFromSource: (source: InspirationSource) => void;
  isLoading: boolean;
  isFetchingSources?: boolean;
  onRandomize: () => void;
  selectedSource: InspirationSource | null;
}

export const InspirationSources: React.FC<InspirationSourcesProps> = ({ sources, onGenerateFromSource, isLoading, isFetchingSources = false, onRandomize, selectedSource }) => {
  return (
    <div className="gen-inspiration">
      <div className="gen-inspiration-header">
        <h3>Inspire-se com estas fontes</h3>
        <button
          onClick={onRandomize}
          disabled={isLoading || isFetchingSources}
          className="gen-btn gen-btn--secondary gen-btn--sm"
          aria-label="Novas sugestões"
        >
          <RefreshIcon className={isFetchingSources ? 'w-5 h-5 animate-spin' : 'w-5 h-5'} />
          <span>{isFetchingSources ? 'A procurar...' : 'Novas Sugestões'}</span>
        </button>
      </div>
      <div className="gen-inspiration-list">
        {sources.map((source, index) => {
          const isSelected = selectedSource && source.url === selectedSource.url;
          return (
            <button
              key={`${source.url}-${index}`}
              onClick={() => onGenerateFromSource(source)}
              disabled={isLoading}
              className={`gen-source-btn ${isSelected ? 'gen-source-btn--active' : ''}`}
            >
              <span className="gen-source-cat">{source.publication}</span>
              <span className="gen-source-title">{source.title}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
