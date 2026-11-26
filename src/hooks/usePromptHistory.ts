import { useState, useCallback, useRef } from 'react';

export interface UsePromptHistoryOptions {
  /** Maximum number of history entries to retain. Defaults to 50. */
  maxEntries?: number;
  /** Optional initial history entries (oldest to newest). */
  initialHistory?: string[];
}

export interface UsePromptHistoryResult {
  /** Stored prompts ordered oldest to newest. */
  history: string[];
  /** Current navigation offset from the newest entry (-1 when editing draft). */
  historyIndex: number;
  /** Record a submitted prompt into history and reset navigation. */
  push: (prompt: string) => void;
  /** Move backward (older) in history; returns the prompt to display or null if at oldest/empty. */
  navigateUp: (currentDraft: string) => string | null;
  /** Move forward (newer) in history; returns the next prompt or saved draft, or null if already at draft. */
  navigateDown: () => string | null;
  /** Reset navigation back to draft mode. */
  resetNavigation: () => void;
  /** Clear all stored history and reset navigation. */
  clear: () => void;
}

export function usePromptHistory(
  options: UsePromptHistoryOptions = {}
): UsePromptHistoryResult {
  const { maxEntries = 50, initialHistory = [] } = options;

  const [history, setHistory] = useState<string[]>(() =>
    initialHistory.slice(-Math.max(1, maxEntries))
  );
  const [historyIndex, setHistoryIndex] = useState<number>(-1);
  const draftRef = useRef<string>('');

  const push = useCallback(
    (prompt: string) => {
      const trimmed = prompt.trim();
      if (!trimmed) return;

      setHistory((prev) => {
        if (prev.length > 0 && prev[prev.length - 1] === trimmed) {
          return prev;
        }
        const next = [...prev, trimmed];
        const limit = Math.max(1, maxEntries);
        return next.length > limit ? next.slice(next.length - limit) : next;
      });
      setHistoryIndex(-1);
      draftRef.current = '';
    },
    [maxEntries]
  );

  const navigateUp = useCallback(
    (currentDraft: string): string | null => {
      if (history.length === 0) return null;

      if (historyIndex === -1) {
        draftRef.current = currentDraft;
      }

      const nextIndex =
        historyIndex === -1
          ? 0
          : Math.min(historyIndex + 1, history.length - 1);

      if (nextIndex === historyIndex) {
        return null;
      }

      setHistoryIndex(nextIndex);
      return history[history.length - 1 - nextIndex];
    },
    [history, historyIndex]
  );

  const navigateDown = useCallback((): string | null => {
    if (historyIndex === -1) return null;

    const nextIndex = historyIndex - 1;
    setHistoryIndex(nextIndex);

    if (nextIndex === -1) {
      return draftRef.current;
    }

    return history[history.length - 1 - nextIndex];
  }, [history, historyIndex]);

  const resetNavigation = useCallback(() => {
    setHistoryIndex(-1);
    draftRef.current = '';
  }, []);

  const clear = useCallback(() => {
    setHistory([]);
    setHistoryIndex(-1);
    draftRef.current = '';
  }, []);

  return {
    history,
    historyIndex,
    push,
    navigateUp,
    navigateDown,
    resetNavigation,
    clear,
  };
}
