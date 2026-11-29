import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAgenticStream } from '../src/hooks/useAgenticStream';

describe('useAgenticStream', () => {
  it('initializes with default empty state', () => {
    const { result } = renderHook(() => useAgenticStream());

    expect(result.current.tokens).toBe('');
    expect(result.current.thought).toBe('');
    expect(result.current.toolCalls).toEqual([]);
    expect(result.current.isStreaming).toBe(false);
    expect(result.current.status).toBe('idle');
  });

  it('accumulates tokens and thoughts during streaming chunks', () => {
    const { result } = renderHook(() => useAgenticStream());

    act(() => {
      result.current.startStream();
      result.current.feedChunk({ type: 'thought', content: 'Analyzing user request... ' });
      result.current.feedChunk({ type: 'thought', content: 'Ready.' });
      result.current.feedChunk({ type: 'token', content: 'Hello ' });
      result.current.feedChunk({ type: 'token', content: 'World!' });
    });

    expect(result.current.isStreaming).toBe(true);
    expect(result.current.status).toBe('streaming');
    expect(result.current.thought).toBe('Analyzing user request... Ready.');
    expect(result.current.tokens).toBe('Hello World!');
  });

  it('tracks tool call lifecycle: start, delta accumulation, and result', () => {
    const { result } = renderHook(() => useAgenticStream());

    act(() => {
      result.current.startStream();
      result.current.feedChunk({
        type: 'tool_call_start',
        toolCallId: 'call_123',
        toolName: 'web_search',
        toolArguments: '{"query":',
      });
    });

    expect(result.current.toolCalls).toHaveLength(1);
    expect(result.current.toolCalls[0].name).toBe('web_search');
    expect(result.current.toolCalls[0].status).toBe('executing');

    act(() => {
      result.current.feedChunk({
        type: 'tool_call_delta',
        toolCallId: 'call_123',
        toolArguments: ' "React 19 release"}',
      });
    });

    expect(result.current.toolCalls[0].arguments).toBe('{"query": "React 19 release"}');
    expect(result.current.toolCalls[0].parsedArguments).toEqual({ query: 'React 19 release' });

    act(() => {
      result.current.feedChunk({
        type: 'tool_call_result',
        toolCallId: 'call_123',
        toolResult: 'React 19 RC released with Action hooks',
      });
      result.current.feedChunk({ type: 'done' });
    });

    expect(result.current.toolCalls[0].status).toBe('completed');
    expect(result.current.toolCalls[0].output).toBe('React 19 RC released with Action hooks');
    expect(result.current.isStreaming).toBe(false);
    expect(result.current.status).toBe('completed');
  });

  it('handles user tool rejection', () => {
    const { result } = renderHook(() => useAgenticStream());

    act(() => {
      result.current.startStream();
      result.current.feedChunk({
        type: 'tool_call_start',
        toolCallId: 'call_danger',
        toolName: 'delete_database',
      });
      result.current.rejectTool('call_danger', 'Permission denied');
    });

    expect(result.current.toolCalls[0].status).toBe('failed');
    expect(result.current.toolCalls[0].error).toBe('Permission denied');
  });

  it('transitions to awaiting_approval on tool_call_requires_action and resumes streaming on approveTool', () => {
    const { result } = renderHook(() => useAgenticStream());

    act(() => {
      result.current.startStream();
      result.current.feedChunk({
        type: 'tool_call_start',
        toolCallId: 'call_hitl_1',
        toolName: 'transfer_funds',
      });
      result.current.feedChunk({
        type: 'tool_call_requires_action',
        toolCallId: 'call_hitl_1',
      });
    });

    expect(result.current.toolCalls[0].status).toBe('requires_action');
    expect(result.current.status).toBe('awaiting_approval');

    act(() => {
      result.current.approveTool('call_hitl_1');
    });

    expect(result.current.toolCalls[0].status).toBe('executing');
    expect(result.current.status).toBe('streaming');
  });

  it('aborts active stream with reason and sets status to aborted', () => {
    const { result } = renderHook(() => useAgenticStream());

    act(() => {
      const signal = result.current.startStream();
      expect(signal.aborted).toBe(false);
      result.current.feedChunk({ type: 'token', content: 'Partial response' });
    });

    expect(result.current.isStreaming).toBe(true);
    expect(result.current.status).toBe('streaming');

    act(() => {
      result.current.abortStream('User pressed cancel');
    });

    expect(result.current.isStreaming).toBe(false);
    expect(result.current.status).toBe('aborted');
    expect(result.current.error?.message).toBe('User pressed cancel');
    expect(result.current.tokens).toBe('Partial response');
  });

  it('accumulates streamed citations and updates them correctly', () => {
    const { result } = renderHook(() => useAgenticStream());

    act(() => {
      result.current.startStream();
      result.current.feedChunk({
        type: 'citation',
        citation: {
          id: 'cite-1',
          number: 1,
          title: 'React Documentation',
          url: 'https://react.dev',
          domain: 'react.dev',
        },
      });
      result.current.feedChunk({
        type: 'citation',
        citation: {
          id: 'cite-2',
          number: 2,
          title: 'TypeScript HandBook',
          url: 'https://typescriptlang.org',
          domain: 'typescriptlang.org',
        },
      });
    });

    expect(result.current.citations).toHaveLength(2);
    expect(result.current.citations?.[0].title).toBe('React Documentation');
    expect(result.current.citations?.[1].title).toBe('TypeScript HandBook');

    // Updating existing citation
    act(() => {
      result.current.feedChunk({
        type: 'citation',
        citation: {
          id: 'cite-1',
          snippet: 'The library for web and native user interfaces',
          isVerified: true,
          title: 'React Documentation',
        },
      });
    });

    expect(result.current.citations).toHaveLength(2);
    expect(result.current.citations?.[0].snippet).toBe('The library for web and native user interfaces');
    expect(result.current.citations?.[0].isVerified).toBe(true);
  });
});
