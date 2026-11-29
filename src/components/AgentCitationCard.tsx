import React, { useState } from 'react';
import { AgentCitation } from '../types';

export interface AgentCitationCardProps {
  citation: AgentCitation;
  onClick?: (citation: AgentCitation) => void;
  compact?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const AgentCitationCard: React.FC<AgentCitationCardProps> = ({
  citation,
  onClick,
  compact = false,
  className = '',
  style = {},
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const handleClick = (e: React.MouseEvent) => {
    if (onClick) {
      e.preventDefault();
      onClick(citation);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if ((e.key === 'Enter' || e.key === ' ') && onClick) {
      e.preventDefault();
      onClick(citation);
    }
  };

  const displayNum = citation.number !== undefined ? citation.number : citation.id;

  if (compact) {
    return (
      <a
        href={citation.url || '#'}
        target={citation.url ? '_blank' : undefined}
        rel={citation.url ? 'noopener noreferrer' : undefined}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
        data-testid={`citation-card-${citation.id}`}
        aria-label={`Citation ${displayNum}: ${citation.title}`}
        className={`agentic-citation-compact ${className}`}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: '6px',
          padding: '2px 8px',
          borderRadius: '12px',
          backgroundColor: '#f3f4f6',
          border: '1px solid #e5e7eb',
          color: '#1f2937',
          textDecoration: 'none',
          fontSize: '12px',
          fontWeight: 500,
          cursor: 'pointer',
          maxWidth: '220px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          verticalAlign: 'baseline',
          transition: 'background-color 0.15s ease, border-color 0.15s ease',
          ...style,
        }}
      >
        <span
          data-testid="citation-number-badge"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '16px',
            height: '16px',
            borderRadius: '50%',
            backgroundColor: '#2563eb',
            color: '#ffffff',
            fontSize: '10px',
            fontWeight: 700,
            flexShrink: 0,
          }}
        >
          {displayNum}
        </span>
        <span
          data-testid="citation-title"
          style={{
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}
          title={citation.title}
        >
          {citation.title}
        </span>
        {citation.domain && (
          <span
            data-testid="citation-domain"
            style={{
              color: '#6b7280',
              fontSize: '11px',
              flexShrink: 0,
            }}
          >
            · {citation.domain}
          </span>
        )}
      </a>
    );
  }

  return (
    <div
      data-testid={`citation-card-${citation.id}`}
      className={`agentic-citation-card ${className}`}
      style={{
        display: 'flex',
        flexDirection: 'column',
        borderRadius: '8px',
        backgroundColor: '#ffffff',
        border: '1px solid #e5e7eb',
        padding: '12px 14px',
        fontSize: '13px',
        boxShadow: '0 1px 2px rgba(0, 0, 0, 0.05)',
        transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
        ...style,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', minWidth: 0 }}>
          <span
            data-testid="citation-number-badge"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '20px',
              height: '20px',
              borderRadius: '50%',
              backgroundColor: '#eff6ff',
              color: '#2563eb',
              border: '1px solid #bfdbfe',
              fontSize: '11px',
              fontWeight: 700,
              flexShrink: 0,
            }}
          >
            {displayNum}
          </span>

          <a
            href={citation.url || '#'}
            target={citation.url ? '_blank' : undefined}
            rel={citation.url ? 'noopener noreferrer' : undefined}
            onClick={handleClick}
            onKeyDown={handleKeyDown}
            data-testid="citation-title-link"
            style={{
              fontWeight: 600,
              color: '#1e40af',
              textDecoration: 'none',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              maxWidth: '300px',
            }}
            title={citation.title}
          >
            {citation.title}
          </a>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexShrink: 0 }}>
          {citation.isVerified && (
            <span
              data-testid="citation-verified-badge"
              title="Verified Source"
              style={{
                fontSize: '11px',
                fontWeight: 600,
                color: '#059669',
                backgroundColor: '#ecfdf5',
                border: '1px solid #a7f3d0',
                borderRadius: '4px',
                padding: '1px 6px',
              }}
            >
              ✓ Verified
            </span>
          )}

          {citation.domain && (
            <span
              data-testid="citation-domain"
              style={{
                fontSize: '11px',
                color: '#6b7280',
                backgroundColor: '#f3f4f6',
                borderRadius: '4px',
                padding: '1px 6px',
              }}
            >
              {citation.domain}
            </span>
          )}
        </div>
      </div>

      {citation.snippet && (
        <div style={{ marginTop: '8px' }}>
          <p
            data-testid="citation-snippet"
            style={{
              margin: 0,
              fontSize: '12px',
              color: '#4b5563',
              lineHeight: 1.5,
              display: isExpanded ? 'block' : '-webkit-box',
              WebkitLineClamp: isExpanded ? undefined : 2,
              WebkitBoxOrient: 'vertical',
              overflow: isExpanded ? 'visible' : 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {citation.snippet}
          </p>

          {citation.snippet.length > 80 && (
            <button
              type="button"
              data-testid="citation-toggle-snippet"
              onClick={() => setIsExpanded((prev) => !prev)}
              style={{
                background: 'none',
                border: 'none',
                padding: 0,
                marginTop: '4px',
                fontSize: '11px',
                color: '#3b82f6',
                cursor: 'pointer',
                fontWeight: 500,
              }}
            >
              {isExpanded ? 'Show less' : 'Show more'}
            </button>
          )}
        </div>
      )}
    </div>
  );
};
