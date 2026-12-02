import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, act } from '@testing-library/react';
import { AgentFeedbackBar } from '../src/components/AgentFeedbackBar';

describe('AgentFeedbackBar', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('renders rating buttons by default and hides copy/regenerate when omitted', () => {
    render(<AgentFeedbackBar />);

    expect(screen.getByTestId('agent-feedback-bar')).toBeDefined();
    expect(screen.getByTestId('feedback-thumbs-up-btn')).toBeDefined();
    expect(screen.getByTestId('feedback-thumbs-down-btn')).toBeDefined();
    expect(screen.queryByTestId('feedback-copy-btn')).toBeNull();
    expect(screen.queryByTestId('feedback-regenerate-btn')).toBeNull();
  });

  it('toggles uncontrolled rating and invokes onRate', () => {
    const onRate = vi.fn();
    render(<AgentFeedbackBar onRate={onRate} />);

    const upBtn = screen.getByTestId('feedback-thumbs-up-btn');
    const downBtn = screen.getByTestId('feedback-thumbs-down-btn');

    fireEvent.click(upBtn);
    expect(onRate).toHaveBeenNthCalledWith(1, 'up');
    expect(upBtn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(upBtn);
    expect(onRate).toHaveBeenNthCalledWith(2, null);
    expect(upBtn.getAttribute('aria-pressed')).toBe('false');

    fireEvent.click(downBtn);
    expect(onRate).toHaveBeenNthCalledWith(3, 'down');
    expect(downBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('supports controlled rating mode', () => {
    const onRate = vi.fn();
    const { rerender } = render(<AgentFeedbackBar rating="up" onRate={onRate} />);

    const upBtn = screen.getByTestId('feedback-thumbs-up-btn');
    expect(upBtn.getAttribute('aria-pressed')).toBe('true');

    fireEvent.click(upBtn);
    expect(onRate).toHaveBeenCalledWith(null);
    // Still 'up' until parent updates prop
    expect(upBtn.getAttribute('aria-pressed')).toBe('true');

    rerender(<AgentFeedbackBar rating={null} onRate={onRate} />);
    expect(upBtn.getAttribute('aria-pressed')).toBe('false');
  });

  it('copies content to clipboard and resets Copied state after timeout', async () => {
    vi.useFakeTimers();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });

    const onCopy = vi.fn();
    render(
      <AgentFeedbackBar
        content="Hello from agent"
        onCopy={onCopy}
        copyFeedbackDurationMs={1500}
      />
    );

    const copyBtn = screen.getByTestId('feedback-copy-btn');
    expect(copyBtn.textContent).toBe('Copy');

    await act(async () => {
      fireEvent.click(copyBtn);
    });

    expect(writeText).toHaveBeenCalledWith('Hello from agent');
    expect(onCopy).toHaveBeenCalledWith('Hello from agent');
    expect(copyBtn.textContent).toBe('Copied');

    act(() => {
      vi.advanceTimersByTime(1500);
    });

    expect(copyBtn.textContent).toBe('Copy');
  });

  it('displays reason chips on downvote and emits selected reason', () => {
    const onRate = vi.fn();
    const onSelectReason = vi.fn();
    render(
      <AgentFeedbackBar
        reasons={['Inaccurate', 'Incomplete', 'Too verbose']}
        onRate={onRate}
        onSelectReason={onSelectReason}
      />
    );

    expect(screen.queryByTestId('feedback-reasons-list')).toBeNull();

    fireEvent.click(screen.getByTestId('feedback-thumbs-down-btn'));
    expect(screen.getByTestId('feedback-reasons-list')).toBeDefined();

    const reasonBtn = screen.getByTestId('feedback-reason-Incomplete');
    fireEvent.click(reasonBtn);

    expect(onSelectReason).toHaveBeenCalledWith('Incomplete');
    expect(onRate).toHaveBeenLastCalledWith('down', 'Incomplete');
    expect(reasonBtn.getAttribute('aria-pressed')).toBe('true');
  });

  it('calls onRegenerate and respects disabled state', () => {
    const onRegenerate = vi.fn();
    const onRate = vi.fn();
    const { rerender } = render(
      <AgentFeedbackBar
        content="Response"
        onRegenerate={onRegenerate}
        onRate={onRate}
      />
    );

    fireEvent.click(screen.getByTestId('feedback-regenerate-btn'));
    expect(onRegenerate).toHaveBeenCalledTimes(1);

    rerender(
      <AgentFeedbackBar
        content="Response"
        onRegenerate={onRegenerate}
        onRate={onRate}
        disabled={true}
      />
    );

    expect((screen.getByTestId('feedback-copy-btn') as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByTestId('feedback-thumbs-up-btn') as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByTestId('feedback-thumbs-down-btn') as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByTestId('feedback-regenerate-btn') as HTMLButtonElement).disabled).toBe(true);
  });
});
