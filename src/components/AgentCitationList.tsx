import React, { useState } from 'react';
import { AgentCitation } from '../types';
import { AgentCitationCard } from './AgentCitationCard';

export interface AgentCitationListProps {
  citations: AgentCitation[];
  onCitationClick?: (citation: AgentCitation) => void;
  title?: string;
  layout?: 'grid' | 'list' | 'compact';
  collapsible?: boolean;
  defaultOpen?: boolean;
  maxVisible?: number;
  className?: string;
  style?: React.CSSProperties;
}

export const AgentCitationList: React.FC<AgentCitationListProps> = ({
  citations = [],
  onCitationClick,
  title = 'Sources',
  layout = 'list',
  collapsible = false,
  defaultOpen = true,
  maxVisible,
  className = '',
  style = {},
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [showAll, setShowAll] = useState(false);

  if (!citations || citations.length === 0) {
    return null;
  }

  const effectiveMax = maxVisible && !showAll ? maxVisible : citations.length;
  const displayedCitations = citations.slice(0, effectiveMax);
  const hiddenCount = citations.length - displayedCitations.length;

  const isCompact = layout === 'compact';
  const isGrid = layout === 'grid';

  return (
    <div
      data-testid="agent-citation-list"
      className={`agentic-citation-list ${className}`}
      style={{
        margin: '12px 0',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        ...style,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: isOpen ? '8px' : '0',
          cursor: collapsible ? 'pointer' : 'default',
          userSelect: 'none',
        }}
        onClick={collapsible ? () => setIsOpen((prev) => !prev) : undefined}
        data-testid="citation-list-header"
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <h4
            style={{
              margin: 0,
              fontSize: '13px',
              fontWeight: 600,
              color: '#374151',
              textTransform: 'uppercase',
              letterSpacing: '0.05em',
            }}
          >
            {title}
          </h4>
          <span
            data-testid="citation-list-count"
            style={{
              fontSize: '11px',
              fontWeight: 600,
              backgroundColor: '#e5e7eb',
              color: '#4b5563',
              borderRadius: '10px',
              padding: '1px 7px',
            }}
          >
            {citations.length}
          </span>
        </div>

        {collapsible && (
          <button
            type="button"
            data-testid="citation-collapse-toggle"
            aria-expanded={isOpen}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '12px',
              color: '#6b7280',
              cursor: 'pointer',
              padding: '2px 4px',
            }}
          >
            {isOpen ? '▲ Collapse' : '▼ Expand'}
          </button>
        )}
      </div>

      {isOpen && (
        <>
          <div
            data-testid="citation-items-container"
            style={{
              display: isCompact ? 'flex' : isGrid ? 'grid' : 'flex',
              flexDirection: isCompact ? 'row' : isGrid ? undefined : 'column',
              flexWrap: isCompact ? 'wrap' : undefined,
              gridTemplateColumns: isGrid ? 'repeat(auto-fill, minmax(240px, 1fr))' : undefined,
              gap: isCompact ? '6px' : '8px',
            }}
          >
            {displayedCitations.map((citation) => (
              <AgentCitationCard
                key={citation.id}
                citation={citation}
                compact={isCompact}
                onClick={onCitationClick}
              />
            ))}
          </div>

          {maxVisible && citations.length > maxVisible && (
            <div style={{ marginTop: '8px' }}>
              <button
                type="button"
                data-testid="citation-show-more-button"
                onClick={() => setShowAll((prev) => !prev)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#2563eb',
                  fontSize: '12px',
                  fontWeight: 500,
                  cursor: 'pointer',
                  padding: 0,
                }}
              >
                {showAll ? 'Show less' : `+ Show ${hiddenCount} more`}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
