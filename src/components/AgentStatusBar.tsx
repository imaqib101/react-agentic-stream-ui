import React from 'react';
import { AgenticStreamState, ToolCallState } from '../types';

export interface AgentStatusBarProps {
  status: AgenticStreamState['status'];
  isStreaming?: boolean;
  stepCount?: number;
  toolCalls?: ToolCallState[];
  tokens?: string;
  error?: Error | null;
  onAbort?: () => void;
  onRetry?: () => void;
  onReset?: () => void;
  showStepCount?: boolean;
  showToolSummary?: boolean;
  showTokenCount?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export const AgentStatusBar: React.FC<AgentStatusBarProps> = ({
  status,
  isStreaming = false,
  stepCount = 0,
  toolCalls = [],
  tokens = '',
  error,
  onAbort,
  onRetry,
  onReset,
  showStepCount = true,
  showToolSummary = true,
  showTokenCount = false,
  className = '',
  style = {},
}) => {
  const effectiveStreaming = isStreaming || status === 'streaming';

  const getStatusConfig = () => {
    switch (status) {
      case 'streaming':
        return {
          label: 'Generating...',
          color: '#2563eb',
          bgColor: '#eff6ff',
          borderColor: '#bfdbfe',
          dotColor: '#3b82f6',
        };
      case 'awaiting_approval':
        return {
          label: 'Action Required',
          color: '#d97706',
          bgColor: '#fffbeb',
          borderColor: '#fde68a',
          dotColor: '#f59e0b',
        };
      case 'completed':
        return {
          label: 'Completed',
          color: '#059669',
          bgColor: '#ecfdf5',
          borderColor: '#a7f3d0',
          dotColor: '#10b981',
        };
      case 'error':
        return {
          label: 'Error',
          color: '#dc2626',
          bgColor: '#fef2f2',
          borderColor: '#fecaca',
          dotColor: '#ef4444',
        };
      case 'aborted':
        return {
          label: 'Cancelled',
          color: '#4b5563',
          bgColor: '#f3f4f6',
          borderColor: '#e5e7eb',
          dotColor: '#6b7280',
        };
      case 'idle':
      default:
        return {
          label: 'Idle',
          color: '#6b7280',
          bgColor: '#f9fafb',
          borderColor: '#e5e7eb',
          dotColor: '#9ca3af',
        };
    }
  };

  const config = getStatusConfig();
  const executingToolsCount = toolCalls.filter((tc) => tc.status === 'executing').length;
  const requiresActionToolsCount = toolCalls.filter((tc) => tc.status === 'requires_action').length;
  const wordCount = tokens.trim() ? tokens.trim().split(/\s+/).length : 0;

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="agent-status-bar"
      className={className}
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '8px',
        padding: '8px 12px',
        borderRadius: '8px',
        border: `1px solid ${config.borderColor}`,
        backgroundColor: config.bgColor,
        fontFamily: 'system-ui, -apple-system, sans-serif',
        fontSize: '13px',
        color: '#1f2937',
        ...style,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <span
            data-testid="agent-status-dot"
            style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: config.dotColor,
              display: 'inline-block',
            }}
          />
          <span
            data-testid="agent-status-label"
            style={{ fontWeight: 600, color: config.color }}
          >
            {config.label}
          </span>
        </div>

        {showStepCount && stepCount > 0 && (
          <span
            data-testid="status-bar-step-badge"
            style={{
              backgroundColor: 'rgba(0,0,0,0.06)',
              padding: '2px 8px',
              borderRadius: '12px',
              fontSize: '12px',
              fontWeight: 500,
            }}
          >
            Step {stepCount}
          </span>
        )}

        {showToolSummary && toolCalls.length > 0 && (
          <div
            data-testid="status-bar-tool-summary"
            style={{ display: 'flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#4b5563' }}
          >
            <span>
              {toolCalls.length} tool{toolCalls.length === 1 ? '' : 's'}
            </span>
            {executingToolsCount > 0 && (
              <span
                data-testid="status-bar-tool-executing"
                style={{ color: '#2563eb', fontWeight: 500 }}
              >
                ({executingToolsCount} running)
              </span>
            )}
            {requiresActionToolsCount > 0 && (
              <span
                data-testid="status-bar-tool-action"
                style={{ color: '#d97706', fontWeight: 600 }}
              >
                ({requiresActionToolsCount} waiting)
              </span>
            )}
          </div>
        )}

        {showTokenCount && tokens.length > 0 && (
          <span
            data-testid="status-bar-token-count"
            style={{ fontSize: '12px', color: '#6b7280' }}
          >
            ~{wordCount} words
          </span>
        )}

        {status === 'error' && error && (
          <span
            data-testid="status-bar-error-message"
            style={{
              color: '#b91c1c',
              fontSize: '12px',
              maxWidth: '300px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
            title={error.message}
          >
            {error.message}
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
        {effectiveStreaming && onAbort && (
          <button
            type="button"
            data-testid="status-bar-abort-btn"
            onClick={onAbort}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 10px',
              fontSize: '12px',
              fontWeight: 600,
              color: '#dc2626',
              backgroundColor: '#fff',
              border: '1px solid #fca5a5',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            <span>⏹</span> Stop
          </button>
        )}

        {status === 'error' && onRetry && (
          <button
            type="button"
            data-testid="status-bar-retry-btn"
            onClick={onRetry}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '4px 10px',
              fontSize: '12px',
              fontWeight: 600,
              color: '#2563eb',
              backgroundColor: '#fff',
              border: '1px solid #bfdbfe',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            <span>🔄</span> Retry
          </button>
        )}

        {!effectiveStreaming && onReset && (status === 'completed' || status === 'error' || status === 'aborted') && (
          <button
            type="button"
            data-testid="status-bar-reset-btn"
            onClick={onReset}
            style={{
              padding: '4px 10px',
              fontSize: '12px',
              fontWeight: 500,
              color: '#4b5563',
              backgroundColor: '#fff',
              border: '1px solid #d1d5db',
              borderRadius: '6px',
              cursor: 'pointer',
            }}
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
};
