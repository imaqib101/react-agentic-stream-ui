import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AgentStatusBar } from '../src/components/AgentStatusBar';
import { ToolCallState } from '../src/types';

describe('AgentStatusBar', () => {
  it('renders default idle status correctly', () => {
    render(<AgentStatusBar status="idle" />);

    expect(screen.getByTestId('agent-status-bar')).toBeDefined();
    expect(screen.getByTestId('agent-status-label').textContent).toBe('Idle');
    expect(screen.queryByTestId('status-bar-abort-btn')).toBeNull();
    expect(screen.queryByTestId('status-bar-retry-btn')).toBeNull();
  });

  it('renders streaming state with abort button when onAbort is provided', () => {
    const handleAbort = vi.fn();
    render(
      <AgentStatusBar
        status="streaming"
        isStreaming={true}
        onAbort={handleAbort}
      />
    );

    expect(screen.getByTestId('agent-status-label').textContent).toBe('Generating...');
    const abortBtn = screen.getByTestId('status-bar-abort-btn');
    expect(abortBtn).toBeDefined();

    fireEvent.click(abortBtn);
    expect(handleAbort).toHaveBeenCalledTimes(1);
  });

  it('renders awaiting_approval status with indicator', () => {
    render(<AgentStatusBar status="awaiting_approval" />);

    expect(screen.getByTestId('agent-status-label').textContent).toBe('Action Required');
  });

  it('renders completed state with reset button when onReset is provided', () => {
    const handleReset = vi.fn();
    render(
      <AgentStatusBar
        status="completed"
        onReset={handleReset}
      />
    );

    expect(screen.getByTestId('agent-status-label').textContent).toBe('Completed');
    const resetBtn = screen.getByTestId('status-bar-reset-btn');
    expect(resetBtn).toBeDefined();

    fireEvent.click(resetBtn);
    expect(handleReset).toHaveBeenCalledTimes(1);
  });

  it('renders error state with error message and retry button', () => {
    const handleRetry = vi.fn();
    const testError = new Error('Rate limit exceeded from provider');
    render(
      <AgentStatusBar
        status="error"
        error={testError}
        onRetry={handleRetry}
      />
    );

    expect(screen.getByTestId('agent-status-label').textContent).toBe('Error');
    expect(screen.getByTestId('status-bar-error-message').textContent).toBe('Rate limit exceeded from provider');

    const retryBtn = screen.getByTestId('status-bar-retry-btn');
    expect(retryBtn).toBeDefined();

    fireEvent.click(retryBtn);
    expect(handleRetry).toHaveBeenCalledTimes(1);
  });

  it('renders cancelled status when aborted', () => {
    render(<AgentStatusBar status="aborted" />);

    expect(screen.getByTestId('agent-status-label').textContent).toBe('Cancelled');
  });

  it('renders step count and tool call summary with active and pending counts', () => {
    const mockTools: ToolCallState[] = [
      { id: '1', name: 'search', arguments: '{}', status: 'completed' },
      { id: '2', name: 'scrape', arguments: '{}', status: 'executing' },
      { id: '3', name: 'send_email', arguments: '{}', status: 'requires_action' },
    ];

    render(
      <AgentStatusBar
        status="streaming"
        stepCount={4}
        toolCalls={mockTools}
        showStepCount={true}
        showToolSummary={true}
      />
    );

    expect(screen.getByTestId('status-bar-step-badge').textContent).toBe('Step 4');
    expect(screen.getByTestId('status-bar-tool-summary').textContent).toContain('3 tools');
    expect(screen.getByTestId('status-bar-tool-executing').textContent).toBe('(1 running)');
    expect(screen.getByTestId('status-bar-tool-action').textContent).toBe('(1 waiting)');
  });

  it('renders word count when showTokenCount is true and tokens are present', () => {
    render(
      <AgentStatusBar
        status="streaming"
        tokens="The autonomous agent has produced output tokens."
        showTokenCount={true}
      />
    );

    expect(screen.getByTestId('status-bar-token-count').textContent).toBe('~7 words');
  });
});
