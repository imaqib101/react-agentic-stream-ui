import React, { useState, useCallback, useRef } from 'react';
import { usePromptHistory } from '../hooks/usePromptHistory';

export interface CopilotPromptInputProps {
  /** Called with the trimmed non-empty prompt when the user submits. */
  onSubmit: (prompt: string) => void | Promise<void>;
  /** Called when the user clicks the Stop button during streaming. */
  onAbort?: () => void;
  /** Whether the agent is currently streaming a response. */
  isStreaming?: boolean;
  /** Disables input and submission (e.g. while awaiting tool approval). */
  disabled?: boolean;
  /** Placeholder text for the prompt textarea. */
  placeholder?: string;
  /** Accessible label for the prompt textarea. */
  ariaLabel?: string;
  /** Label for the submit button. Defaults to "Send". */
  submitLabel?: string;
  /** Label for the abort button shown while streaming. Defaults to "Stop". */
  abortLabel?: string;
  /** Optional maximum character length. */
  maxLength?: number;
  /** Show character counter in the footer. */
  showCharCount?: boolean;
  /** Enable ArrowUp / ArrowDown navigation through submitted prompts. Defaults to true. */
  enableHistory?: boolean;
  /** Maximum number of prompts retained in history. Defaults to 50. */
  maxHistoryEntries?: number;
  /** Optional initial prompt text. */
  initialValue?: string;
  className?: string;
  style?: React.CSSProperties;
}

export const CopilotPromptInput: React.FC<CopilotPromptInputProps> = ({
  onSubmit,
  onAbort,
  isStreaming = false,
  disabled = false,
  placeholder = 'Ask anything...',
  ariaLabel = 'Prompt input',
  submitLabel = 'Send',
  abortLabel = 'Stop',
  maxLength,
  showCharCount = false,
  enableHistory = true,
  maxHistoryEntries = 50,
  initialValue = '',
  className = '',
  style = {},
}) => {
  const [value, setValue] = useState<string>(initialValue);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const { push, navigateUp, navigateDown, resetNavigation } = usePromptHistory({
    maxEntries: maxHistoryEntries,
  });

  const canSubmit = !disabled && !isStreaming && value.trim().length > 0;

  const submitPrompt = useCallback(() => {
    const trimmed = value.trim();
    if (!trimmed || disabled || isStreaming) return;

    if (enableHistory) {
      push(trimmed);
    } else {
      resetNavigation();
    }

    setValue('');
    onSubmit(trimmed);
  }, [value, disabled, isStreaming, enableHistory, push, resetNavigation, onSubmit]);

  const handleFormSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    submitPrompt();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitPrompt();
      return;
    }

    if (!enableHistory) return;

    const target = e.currentTarget;
    if (e.key === 'ArrowUp') {
      const atStart = target.selectionStart === 0 && target.selectionEnd === 0;
      const isSingleLine = !value.includes('\n');
      if (atStart || isSingleLine) {
        const prev = navigateUp(value);
        if (prev !== null) {
          e.preventDefault();
          setValue(prev);
        }
      }
    } else if (e.key === 'ArrowDown') {
      const atEnd =
        target.selectionStart === value.length &&
        target.selectionEnd === value.length;
      const isSingleLine = !value.includes('\n');
      if (atEnd || isSingleLine) {
        const next = navigateDown();
        if (next !== null) {
          e.preventDefault();
          setValue(next);
        }
      }
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setValue(e.target.value);
    resetNavigation();
  };

  return (
    <form
      onSubmit={handleFormSubmit}
      className={`agentic-prompt-input ${className}`.trim()}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: '8px',
        padding: '10px 12px',
        borderRadius: '10px',
        border: '1px solid #d1d5db',
        backgroundColor: disabled ? '#f9fafb' : '#ffffff',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        ...style,
      }}
    >
      <textarea
        ref={textareaRef}
        value={value}
        onChange={handleChange}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        aria-label={ariaLabel}
        disabled={disabled}
        maxLength={maxLength}
        rows={2}
        style={{
          width: '100%',
          resize: 'vertical',
          border: 'none',
          outline: 'none',
          backgroundColor: 'transparent',
          fontSize: '14px',
          lineHeight: 1.5,
          color: '#111827',
          fontFamily: 'inherit',
        }}
      />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: '8px',
        }}
      >
        <span
          data-testid="prompt-char-count"
          style={{
            fontSize: '12px',
            color: '#6b7280',
          }}
        >
          {showCharCount
            ? maxLength !== undefined
              ? `${value.length}/${maxLength}`
              : `${value.length}`
            : null}
        </span>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isStreaming && onAbort ? (
            <button
              type="button"
              onClick={onAbort}
              aria-label={abortLabel}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid #fecaca',
                backgroundColor: '#fef2f2',
                color: '#dc2626',
                fontSize: '13px',
                fontWeight: 500,
                cursor: 'pointer',
              }}
            >
              {abortLabel}
            </button>
          ) : (
            <button
              type="submit"
              disabled={!canSubmit}
              aria-label={submitLabel}
              style={{
                padding: '6px 14px',
                borderRadius: '6px',
                border: 'none',
                backgroundColor: canSubmit ? '#2563eb' : '#e5e7eb',
                color: canSubmit ? '#ffffff' : '#9ca3af',
                fontSize: '13px',
                fontWeight: 500,
                cursor: canSubmit ? 'pointer' : 'not-allowed',
              }}
            >
              {submitLabel}
            </button>
          )}
        </div>
      </div>
    </form>
  );
};
