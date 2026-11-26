import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { CopilotPromptInput } from '../src/components/CopilotPromptInput';

describe('CopilotPromptInput', () => {
  it('submits trimmed non-empty prompt on Enter and clears input', () => {
    const onSubmit = vi.fn();
    render(<CopilotPromptInput onSubmit={onSubmit} />);

    const textarea = screen.getByLabelText('Prompt input') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: '  Explain streams  ' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith('Explain streams');
    expect(textarea.value).toBe('');
  });

  it('does not submit on Shift+Enter or when input is whitespace-only', () => {
    const onSubmit = vi.fn();
    render(<CopilotPromptInput onSubmit={onSubmit} />);

    const textarea = screen.getByLabelText('Prompt input') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: '   ' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.change(textarea, { target: { value: 'line 1' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: true });
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('shows Stop button when streaming and invokes onAbort', () => {
    const onSubmit = vi.fn();
    const onAbort = vi.fn();
    render(
      <CopilotPromptInput
        onSubmit={onSubmit}
        onAbort={onAbort}
        isStreaming={true}
      />
    );

    const stopBtn = screen.getByRole('button', { name: 'Stop' });
    fireEvent.click(stopBtn);
    expect(onAbort).toHaveBeenCalledTimes(1);
  });

  it('navigates submitted prompt history with ArrowUp and ArrowDown', () => {
    const onSubmit = vi.fn();
    render(<CopilotPromptInput onSubmit={onSubmit} />);

    const textarea = screen.getByLabelText('Prompt input') as HTMLTextAreaElement;
    fireEvent.change(textarea, { target: { value: 'first query' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

    fireEvent.change(textarea, { target: { value: 'second query' } });
    fireEvent.keyDown(textarea, { key: 'Enter', shiftKey: false });

    fireEvent.change(textarea, { target: { value: 'wip' } });
    fireEvent.keyDown(textarea, { key: 'ArrowUp' });
    expect(textarea.value).toBe('second query');

    fireEvent.keyDown(textarea, { key: 'ArrowUp' });
    expect(textarea.value).toBe('first query');

    fireEvent.keyDown(textarea, { key: 'ArrowDown' });
    expect(textarea.value).toBe('second query');

    fireEvent.keyDown(textarea, { key: 'ArrowDown' });
    expect(textarea.value).toBe('wip');
  });

  it('displays character count when showCharCount is enabled', () => {
    render(
      <CopilotPromptInput
        onSubmit={vi.fn()}
        showCharCount={true}
        maxLength={100}
        initialValue="hello"
      />
    );

    expect(screen.getByTestId('prompt-char-count').textContent).toBe('5/100');
  });
});
