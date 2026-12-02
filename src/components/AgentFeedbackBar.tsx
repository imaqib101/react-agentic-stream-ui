import React, { useState, useEffect, useRef, useCallback } from 'react';

export type FeedbackRating = 'up' | 'down' | null;

export interface AgentFeedbackBarProps {
  /** Text content to copy when the copy button is clicked. */
  content?: string;
  /** Controlled rating value. */
  rating?: FeedbackRating;
  /** Initial rating for uncontrolled usage. */
  defaultRating?: FeedbackRating;
  /** Called when the user selects or clears a rating, or picks a downvote reason. */
  onRate?: (rating: FeedbackRating, reason?: string) => void;
  /** Called when the user clicks the regenerate button. */
  onRegenerate?: () => void;
  /** Called after content is copied to the clipboard. */
  onCopy?: (content: string) => void;
  /** Optional quick-feedback reason chips displayed when rating is 'down'. */
  reasons?: string[];
  /** Controlled selected reason chip. */
  selectedReason?: string | null;
  /** Called when a reason chip is selected. */
  onSelectReason?: (reason: string) => void;
  /** Show copy button when content is provided (default: true). */
  showCopy?: boolean;
  /** Show thumbs up/down rating buttons (default: true). */
  showRating?: boolean;
  /** Duration in ms to show the "Copied" confirmation (default: 2000). */
  copyFeedbackDurationMs?: number;
  /** Disable all interactive controls. */
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const DEFAULT_BTN_STYLE: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: '4px',
  padding: '4px 8px',
  fontSize: '12px',
  fontWeight: 500,
  lineHeight: 1.2,
  borderRadius: '6px',
  border: '1px solid #e5e7eb',
  backgroundColor: '#ffffff',
  color: '#4b5563',
  cursor: 'pointer',
  transition: 'background-color 0.15s ease, border-color 0.15s ease, color 0.15s ease',
};

export const AgentFeedbackBar: React.FC<AgentFeedbackBarProps> = ({
  content,
  rating: controlledRating,
  defaultRating = null,
  onRate,
  onRegenerate,
  onCopy,
  reasons = [],
  selectedReason: controlledReason,
  onSelectReason,
  showCopy = true,
  showRating = true,
  copyFeedbackDurationMs = 2000,
  disabled = false,
  className = '',
  style = {},
}) => {
  const isRatingControlled = controlledRating !== undefined;
  const isReasonControlled = controlledReason !== undefined;

  const [internalRating, setInternalRating] = useState<FeedbackRating>(defaultRating);
  const [internalReason, setInternalReason] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeRating = isRatingControlled ? controlledRating : internalRating;
  const activeReason = isReasonControlled ? controlledReason : internalReason;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = useCallback(async () => {
    if (disabled || content === undefined) return;

    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(content);
      }
      setCopied(true);
      onCopy?.(content);

      if (copyTimerRef.current !== null) {
        clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = setTimeout(() => {
        setCopied(false);
        copyTimerRef.current = null;
      }, copyFeedbackDurationMs);
    } catch {
      // Clipboard write rejected; do not mark as copied
    }
  }, [disabled, content, onCopy, copyFeedbackDurationMs]);

  const handleToggleRating = useCallback(
    (next: 'up' | 'down') => {
      if (disabled) return;
      const resolved: FeedbackRating = activeRating === next ? null : next;
      if (!isRatingControlled) {
        setInternalRating(resolved);
      }
      if (resolved !== 'down' && !isReasonControlled) {
        setInternalReason(null);
      }
      onRate?.(resolved);
    },
    [disabled, activeRating, isRatingControlled, isReasonControlled, onRate]
  );

  const handleReasonClick = useCallback(
    (reason: string) => {
      if (disabled) return;
      if (!isReasonControlled) {
        setInternalReason(reason);
      }
      onSelectReason?.(reason);
      onRate?.('down', reason);
    },
    [disabled, isReasonControlled, onSelectReason, onRate]
  );

  const shouldShowCopy = showCopy && content !== undefined;

  return (
    <div
      data-testid="agent-feedback-bar"
      className={className}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        ...style,
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '6px',
        }}
      >
        {shouldShowCopy && (
          <button
            type="button"
            data-testid="feedback-copy-btn"
            aria-label={copied ? 'Copied to clipboard' : 'Copy response'}
            disabled={disabled}
            onClick={handleCopy}
            style={{
              ...DEFAULT_BTN_STYLE,
              color: copied ? '#059669' : '#4b5563',
              borderColor: copied ? '#a7f3d0' : '#e5e7eb',
              backgroundColor: copied ? '#ecfdf5' : '#ffffff',
              opacity: disabled ? 0.5 : 1,
              cursor: disabled ? 'not-allowed' : 'pointer',
            }}
          >
            {copied ? 'Copied' : 'Copy'}
          </button>
        )}

        {showRating && (
          <>
            <button
              type="button"
              data-testid="feedback-thumbs-up-btn"
              aria-label="Helpful response"
              aria-pressed={activeRating === 'up'}
              disabled={disabled}
              onClick={() => handleToggleRating('up')}
              style={{
                ...DEFAULT_BTN_STYLE,
                color: activeRating === 'up' ? '#059669' : '#4b5563',
                borderColor: activeRating === 'up' ? '#a7f3d0' : '#e5e7eb',
                backgroundColor: activeRating === 'up' ? '#ecfdf5' : '#ffffff',
                opacity: disabled ? 0.5 : 1,
                cursor: disabled ? 'not-allowed' : 'pointer',
              }}
            >
              👍
            </button>

            <button
              type="button"
              data-testid="feedback-thumbs-down-btn"
              aria-label="Unhelpful response"
              aria-pressed={activeRating === 'down'}
              disabled={disabled}
              onClick={() => handleToggleRating('down')}
              style={{
                ...DEFAULT_BTN_STYLE,
                color: activeRating === 'down' ? '#dc2626' : '#4b5563',
                borderColor: activeRating === 'down' ? '#fecaca' : '#e5e7eb',
                backgroundColor: activeRating === 'down' ? '#fef2f2' : '#ffffff',
                opacity: disabled ? 0.5 : 1,
                cursor: disabled ? 'not-allowed' : 'pointer',
              }}
            >
              👎
            </button>
          </>
        )}

        {onRegenerate && (
          <button
            type="button"
            data-testid="feedback-regenerate-btn"
            aria-label="Regenerate response"
            disabled={disabled}
            onClick={onRegenerate}
            style={{
              ...DEFAULT_BTN_STYLE,
              opacity: disabled ? 0.5 : 1,
              cursor: disabled ? 'not-allowed' : 'pointer',
            }}
          >
            Regenerate
          </button>
        )}
      </div>

      {activeRating === 'down' && reasons.length > 0 && (
        <div
          data-testid="feedback-reasons-list"
          role="group"
          aria-label="Feedback reasons"
          style={{
            display: 'flex',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '6px',
          }}
        >
          {reasons.map((reason) => {
            const isSelected = activeReason === reason;
            return (
              <button
                key={reason}
                type="button"
                data-testid={`feedback-reason-${reason}`}
                aria-pressed={isSelected}
                disabled={disabled}
                onClick={() => handleReasonClick(reason)}
                style={{
                  ...DEFAULT_BTN_STYLE,
                  fontSize: '11px',
                  padding: '3px 8px',
                  borderRadius: '9999px',
                  color: isSelected ? '#dc2626' : '#4b5563',
                  borderColor: isSelected ? '#fca5a5' : '#e5e7eb',
                  backgroundColor: isSelected ? '#fef2f2' : '#f9fafb',
                  opacity: disabled ? 0.5 : 1,
                  cursor: disabled ? 'not-allowed' : 'pointer',
                }}
              >
                {reason}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
