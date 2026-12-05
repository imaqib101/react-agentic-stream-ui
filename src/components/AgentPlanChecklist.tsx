import React, { useState, useCallback } from 'react';
import { PlanStep, PlanStepStatus } from '../types';

export interface AgentPlanChecklistProps {
  /** Array of plan steps to render. */
  steps: PlanStep[];
  /** Optional title for the plan section (default: "Execution Plan"). */
  title?: string;
  /** Whether the plan is currently running/executing. */
  isRunning?: boolean;
  /** Allow clicking a step row to expand/collapse descriptions & substeps. (default: true) */
  collapsible?: boolean;
  /** Array of step IDs that should be expanded by default. */
  defaultExpandedStepIds?: string[];
  /** Allow clicking step status indicator or action to cycle/toggle status. (default: false) */
  interactive?: boolean;
  /** Show the progress percentage bar at the top. (default: true) */
  showProgress?: boolean;
  /** Show the step count / completion badge. (default: true) */
  showStepSummary?: boolean;
  /** Callback fired when a step item is clicked. */
  onStepClick?: (step: PlanStep) => void;
  /** Callback fired when a step's status is toggled in interactive mode. */
  onStepToggle?: (stepId: string, nextStatus: PlanStepStatus) => void;
  /** Optional custom CSS class. */
  className?: string;
  /** Optional inline styles. */
  style?: React.CSSProperties;
}

function formatDuration(ms?: number): string | null {
  if (ms === undefined || ms === null) return null;
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function getNextToggleStatus(current: PlanStepStatus): PlanStepStatus {
  if (current === 'completed') return 'pending';
  return 'completed';
}

export const AgentPlanChecklist: React.FC<AgentPlanChecklistProps> = ({
  steps,
  title = 'Execution Plan',
  isRunning = false,
  collapsible = true,
  defaultExpandedStepIds = [],
  interactive = false,
  showProgress = true,
  showStepSummary = true,
  onStepClick,
  onStepToggle,
  className = '',
  style = {},
}) => {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(
    () => new Set(defaultExpandedStepIds)
  );

  const toggleExpand = useCallback((id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }, []);

  const total = steps.length;
  const completed = steps.filter((s) => s.status === 'completed').length;
  const skipped = steps.filter((s) => s.status === 'skipped').length;
  const failed = steps.filter((s) => s.status === 'failed').length;
  const progressPercent = total === 0 ? 0 : Math.min(100, Math.round(((completed + skipped) / total) * 100));
  const isAllComplete = total > 0 && completed + skipped === total;

  const renderStatusIcon = (step: PlanStep) => {
    switch (step.status) {
      case 'completed':
        return (
          <span
            data-testid="status-icon-completed"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '18px',
              height: '18px',
              borderRadius: '50%',
              backgroundColor: '#10b981',
              color: '#ffffff',
              fontSize: '11px',
              fontWeight: 'bold',
              flexShrink: 0,
            }}
          >
            ✓
          </span>
        );
      case 'in_progress':
        return (
          <span
            data-testid="status-icon-in_progress"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '18px',
              height: '18px',
              borderRadius: '50%',
              backgroundColor: '#dbeafe',
              border: '2px solid #2563eb',
              color: '#2563eb',
              fontSize: '10px',
              fontWeight: 'bold',
              flexShrink: 0,
            }}
          >
            ●
          </span>
        );
      case 'failed':
        return (
          <span
            data-testid="status-icon-failed"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '18px',
              height: '18px',
              borderRadius: '50%',
              backgroundColor: '#ef4444',
              color: '#ffffff',
              fontSize: '11px',
              fontWeight: 'bold',
              flexShrink: 0,
            }}
          >
            ✕
          </span>
        );
      case 'skipped':
        return (
          <span
            data-testid="status-icon-skipped"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '18px',
              height: '18px',
              borderRadius: '50%',
              backgroundColor: '#f3f4f6',
              border: '1px solid #d1d5db',
              color: '#9ca3af',
              fontSize: '11px',
              fontWeight: 'bold',
              flexShrink: 0,
            }}
          >
            —
          </span>
        );
      case 'pending':
      default:
        return (
          <span
            data-testid="status-icon-pending"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '18px',
              height: '18px',
              borderRadius: '50%',
              border: '1.5px solid #d1d5db',
              backgroundColor: '#ffffff',
              flexShrink: 0,
            }}
          />
        );
    }
  };

  const renderSubstepIcon = (status: PlanStepStatus) => {
    switch (status) {
      case 'completed':
        return <span style={{ color: '#10b981', fontSize: '12px' }}>✓</span>;
      case 'in_progress':
        return <span style={{ color: '#2563eb', fontSize: '10px' }}>●</span>;
      case 'failed':
        return <span style={{ color: '#ef4444', fontSize: '12px' }}>✕</span>;
      case 'skipped':
        return <span style={{ color: '#9ca3af', fontSize: '12px' }}>—</span>;
      case 'pending':
      default:
        return <span style={{ color: '#d1d5db', fontSize: '10px' }}>○</span>;
    }
  };

  return (
    <div
      data-testid="agent-plan-checklist"
      className={className}
      style={{
        borderRadius: '10px',
        border: '1px solid #e5e7eb',
        backgroundColor: '#ffffff',
        padding: '14px 16px',
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
        fontSize: '13px',
        color: '#1f2937',
        ...style,
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          marginBottom: showProgress ? '8px' : '12px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <span style={{ fontWeight: 600, fontSize: '14px', color: '#111827' }}>
            {title}
          </span>
          {isRunning && (
            <span
              data-testid="plan-running-indicator"
              style={{
                display: 'inline-block',
                width: '7px',
                height: '7px',
                borderRadius: '50%',
                backgroundColor: '#3b82f6',
              }}
              title="Executing plan"
            />
          )}
        </div>

        {showStepSummary && total > 0 && (
          <div
            data-testid="plan-summary-badge"
            style={{
              fontSize: '12px',
              fontWeight: 500,
              padding: '2px 8px',
              borderRadius: '9999px',
              backgroundColor: isAllComplete
                ? '#ecfdf5'
                : failed > 0
                ? '#fef2f2'
                : '#f3f4f6',
              color: isAllComplete
                ? '#059669'
                : failed > 0
                ? '#dc2626'
                : '#4b5563',
            }}
          >
            {isAllComplete
              ? 'Completed'
              : failed > 0
              ? `${failed} failed`
              : `${completed} of ${total} completed`}
          </div>
        )}
      </div>

      {/* Progress Bar */}
      {showProgress && total > 0 && (
        <div
          data-testid="plan-progress-container"
          style={{
            height: '4px',
            backgroundColor: '#f3f4f6',
            borderRadius: '2px',
            overflow: 'hidden',
            marginBottom: '12px',
          }}
        >
          <div
            data-testid="plan-progress-bar"
            style={{
              height: '100%',
              width: `${progressPercent}%`,
              backgroundColor: failed > 0 ? '#ef4444' : isAllComplete ? '#10b981' : '#3b82f6',
              transition: 'width 0.25s ease',
            }}
          />
        </div>
      )}

      {/* Steps List */}
      {steps.length === 0 ? (
        <div
          data-testid="plan-empty-state"
          style={{ color: '#9ca3af', fontStyle: 'italic', padding: '8px 0' }}
        >
          No steps in plan.
        </div>
      ) : (
        <div role="list" aria-label={title} style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {steps.map((step) => {
            const hasDetails = Boolean(step.description || (step.substeps && step.substeps.length > 0));
            const isExpanded = expandedIds.has(step.id);
            const durationText = formatDuration(step.durationMs);

            return (
              <div
                key={step.id}
                role="listitem"
                data-testid={`plan-step-${step.id}`}
                aria-current={step.status === 'in_progress' ? 'step' : undefined}
                style={{
                  borderRadius: '6px',
                  border: step.status === 'in_progress' ? '1px solid #bfdbfe' : '1px solid #f3f4f6',
                  backgroundColor: step.status === 'in_progress' ? '#f0f7ff' : '#ffffff',
                  padding: '8px 10px',
                  transition: 'background-color 0.15s ease, border-color 0.15s ease',
                }}
              >
                {/* Step Main Row */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '10px',
                    cursor: onStepClick || (collapsible && hasDetails) ? 'pointer' : 'default',
                  }}
                  onClick={() => {
                    onStepClick?.(step);
                    if (collapsible && hasDetails) {
                      toggleExpand(step.id);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onStepClick?.(step);
                      if (collapsible && hasDetails) {
                        toggleExpand(step.id);
                      }
                    }
                  }}
                  tabIndex={onStepClick || (collapsible && hasDetails) ? 0 : undefined}
                  role={onStepClick || (collapsible && hasDetails) ? 'button' : undefined}
                  aria-expanded={hasDetails ? isExpanded : undefined}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
                    {interactive ? (
                      <button
                        type="button"
                        data-testid={`step-toggle-${step.id}`}
                        aria-label={`Toggle step ${step.title}`}
                        style={{
                          background: 'none',
                          border: 'none',
                          padding: 0,
                          cursor: 'pointer',
                          display: 'inline-flex',
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          const nextStatus = getNextToggleStatus(step.status);
                          onStepToggle?.(step.id, nextStatus);
                        }}
                      >
                        {renderStatusIcon(step)}
                      </button>
                    ) : (
                      renderStatusIcon(step)
                    )}

                    <span
                      data-testid={`step-title-${step.id}`}
                      style={{
                        fontWeight: step.status === 'in_progress' ? 600 : 500,
                        color:
                          step.status === 'skipped'
                            ? '#9ca3af'
                            : step.status === 'failed'
                            ? '#b91c1c'
                            : step.status === 'in_progress'
                            ? '#1d4ed8'
                            : '#374151',
                        textDecoration: step.status === 'skipped' ? 'line-through' : 'none',
                        wordBreak: 'break-word',
                      }}
                    >
                      {step.title}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexShrink: 0 }}>
                    {durationText && (
                      <span
                        data-testid={`step-duration-${step.id}`}
                        style={{ fontSize: '11px', color: '#9ca3af', fontVariantNumeric: 'tabular-nums' }}
                      >
                        {durationText}
                      </span>
                    )}

                    {hasDetails && collapsible && (
                      <span
                        data-testid={`step-expand-icon-${step.id}`}
                        style={{
                          fontSize: '11px',
                          color: '#6b7280',
                          transform: isExpanded ? 'rotate(180deg)' : 'rotate(0deg)',
                          transition: 'transform 0.15s ease',
                          display: 'inline-block',
                        }}
                      >
                        ▼
                      </span>
                    )}
                  </div>
                </div>

                {/* Expanded Details: Description & Substeps */}
                {hasDetails && isExpanded && (
                  <div
                    data-testid={`step-details-${step.id}`}
                    style={{
                      marginTop: '8px',
                      paddingLeft: '28px',
                      borderTop: '1px dashed #e5e7eb',
                      paddingTop: '6px',
                    }}
                  >
                    {step.description && (
                      <p
                        data-testid={`step-description-${step.id}`}
                        style={{ margin: '0 0 6px 0', fontSize: '12px', color: '#4b5563', lineHeight: 1.4 }}
                      >
                        {step.description}
                      </p>
                    )}

                    {step.substeps && step.substeps.length > 0 && (
                      <div
                        data-testid={`step-substeps-${step.id}`}
                        style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}
                      >
                        {step.substeps.map((sub) => (
                          <div
                            key={sub.id}
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              gap: '6px',
                              fontSize: '12px',
                              color: sub.status === 'completed' ? '#059669' : '#4b5563',
                            }}
                          >
                            {renderSubstepIcon(sub.status)}
                            <span
                              style={{
                                textDecoration: sub.status === 'skipped' ? 'line-through' : 'none',
                              }}
                            >
                              {sub.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
