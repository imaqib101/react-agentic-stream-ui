import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { usePromptHistory } from '../src/hooks/usePromptHistory';

describe('usePromptHistory', () => {
  it('stores trimmed prompts, deduplicates consecutive identical entries, and caps maxEntries', () => {
    const { result } = renderHook(() => usePromptHistory({ maxEntries: 2 }));

    act(() => {
      result.current.push('   ');
      result.current.push('  first prompt  ');
      result.current.push('first prompt');
      result.current.push('second prompt');
      result.current.push('third prompt');
    });

    expect(result.current.history).toEqual(['second prompt', 'third prompt']);
    expect(result.current.historyIndex).toBe(-1);
  });

  it('navigates up and down through history while preserving unsent draft', () => {
    const { result } = renderHook(() =>
      usePromptHistory({ initialHistory: ['older', 'newer'] })
    );

    let nav: string | null = null;
    act(() => {
      nav = result.current.navigateUp('my draft');
    });
    expect(nav).toBe('newer');
    expect(result.current.historyIndex).toBe(0);

    act(() => {
      nav = result.current.navigateUp('newer');
    });
    expect(nav).toBe('older');
    expect(result.current.historyIndex).toBe(1);

    // At oldest entry, further up returns null
    act(() => {
      nav = result.current.navigateUp('older');
    });
    expect(nav).toBeNull();

    // Navigate back down to newer, then draft
    act(() => {
      nav = result.current.navigateDown();
    });
    expect(nav).toBe('newer');

    act(() => {
      nav = result.current.navigateDown();
    });
    expect(nav).toBe('my draft');
    expect(result.current.historyIndex).toBe(-1);

    // Already at draft
    act(() => {
      nav = result.current.navigateDown();
    });
    expect(nav).toBeNull();
  });

  it('clears history and resets navigation', () => {
    const { result } = renderHook(() =>
      usePromptHistory({ initialHistory: ['one', 'two'] })
    );

    act(() => {
      result.current.navigateUp('');
    });
    expect(result.current.historyIndex).toBe(0);

    act(() => {
      result.current.clear();
    });
    expect(result.current.history).toEqual([]);
    expect(result.current.historyIndex).toBe(-1);
  });
});
