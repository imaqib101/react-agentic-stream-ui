import { useReducer, useCallback, useRef } from 'react';
import { AgenticStreamState, StreamChunk, ToolCallState } from '../types';

type AgenticAction =
  | { type: 'START_STREAM' }
  | { type: 'FEED_CHUNK'; chunk: StreamChunk }
  | { type: 'APPROVE_TOOL'; toolCallId: string }
  | { type: 'REJECT_TOOL'; toolCallId: string; reason?: string }
  | { type: 'FINISH_STREAM' }
  | { type: 'ABORT_STREAM'; reason?: string }
  | { type: 'STREAM_ERROR'; error: Error }
  | { type: 'RESET' };

const initialState: AgenticStreamState = {
  tokens: '',
  thought: '',
  toolCalls: [],
  citations: [],
  isStreaming: false,
  status: 'idle',
  error: null,
  stepCount: 0,
};

function agenticStreamReducer(state: AgenticStreamState, action: AgenticAction): AgenticStreamState {
  switch (action.type) {
    case 'START_STREAM':
      return {
        ...state,
        tokens: '',
        thought: '',
        toolCalls: [],
        citations: [],
        isStreaming: true,
        status: 'streaming',
        error: null,
        stepCount: 0,
      };

    case 'FEED_CHUNK': {
      const { chunk } = action;

      switch (chunk.type) {
        case 'token':
          return {
            ...state,
            tokens: state.tokens + (chunk.content || ''),
          };

        case 'thought':
          return {
            ...state,
            thought: state.thought + (chunk.content || ''),
          };

        case 'tool_call_start': {
          if (!chunk.toolCallId) return state;
          const newToolCall: ToolCallState = {
            id: chunk.toolCallId,
            name: chunk.toolName || 'unknown_tool',
            arguments: chunk.toolArguments || '',
            status: 'executing',
            startedAt: chunk.timestamp || Date.now(),
          };
          return {
            ...state,
            toolCalls: [...state.toolCalls, newToolCall],
          };
        }

        case 'tool_call_delta': {
          if (!chunk.toolCallId) return state;
          return {
            ...state,
            toolCalls: state.toolCalls.map((tc) => {
              if (tc.id !== chunk.toolCallId) return tc;
              const nextArgs = tc.arguments + (chunk.toolArguments || '');
              let parsed: Record<string, unknown> | undefined;
              try {
                parsed = JSON.parse(nextArgs);
              } catch {
                // partial JSON still streaming
              }
              return {
                ...tc,
                arguments: nextArgs,
                parsedArguments: parsed || tc.parsedArguments,
              };
            }),
          };
        }

        case 'tool_call_requires_action': {
          if (!chunk.toolCallId) return state;
          const updatedToolCalls = state.toolCalls.map((tc) =>
            tc.id === chunk.toolCallId
              ? { ...tc, status: 'requires_action' as const }
              : tc
          );
          return {
            ...state,
            status: 'awaiting_approval',
            toolCalls: updatedToolCalls,
          };
        }

        case 'tool_call_result': {
          if (!chunk.toolCallId) return state;
          return {
            ...state,
            toolCalls: state.toolCalls.map((tc) => {
              if (tc.id !== chunk.toolCallId) return tc;
              let parsed: Record<string, unknown> | undefined;
              try {
                parsed = JSON.parse(tc.arguments);
              } catch {
                // keep existing
              }
              return {
                ...tc,
                parsedArguments: parsed || tc.parsedArguments,
                output: chunk.toolResult,
                error: chunk.error,
                status: chunk.error ? 'failed' : 'completed',
                completedAt: chunk.timestamp || Date.now(),
              };
            }),
          };
        }

        case 'step_finish':
          return {
            ...state,
            stepCount: state.stepCount + 1,
          };

        case 'citation': {
          if (!chunk.citation) return state;
          const cite = chunk.citation;
          const currentCitations = state.citations || [];
          const existingIdx = currentCitations.findIndex((c) => c.id === cite.id);
          const updatedCitations =
            existingIdx >= 0
              ? currentCitations.map((c, i) => (i === existingIdx ? { ...c, ...cite } : c))
              : [...currentCitations, cite];
          return {
            ...state,
            citations: updatedCitations,
          };
        }

        case 'done':
          return {
            ...state,
            isStreaming: false,
            status: 'completed',
          };

        case 'error':
          return {
            ...state,
            isStreaming: false,
            status: 'error',
            error: new Error(chunk.error || 'Agent stream error'),
          };

        default:
          return state;
      }
    }

    case 'APPROVE_TOOL': {
      const updatedToolCalls = state.toolCalls.map((tc) =>
        tc.id === action.toolCallId ? { ...tc, status: 'executing' as const } : tc
      );
      const hasPendingApproval = updatedToolCalls.some((tc) => tc.status === 'requires_action');
      return {
        ...state,
        status: hasPendingApproval ? 'awaiting_approval' : state.isStreaming ? 'streaming' : state.status,
        toolCalls: updatedToolCalls,
      };
    }

    case 'REJECT_TOOL': {
      const updatedToolCalls = state.toolCalls.map((tc) =>
        tc.id === action.toolCallId
          ? { ...tc, status: 'failed' as const, error: action.reason || 'Rejected by user' }
          : tc
      );
      const hasPendingApproval = updatedToolCalls.some((tc) => tc.status === 'requires_action');
      return {
        ...state,
        status: hasPendingApproval ? 'awaiting_approval' : state.isStreaming ? 'streaming' : state.status,
        toolCalls: updatedToolCalls,
      };
    }

    case 'FINISH_STREAM':
      return {
        ...state,
        isStreaming: false,
        status: 'completed',
      };

    case 'ABORT_STREAM':
      return {
        ...state,
        isStreaming: false,
        status: 'aborted',
        error: action.reason ? new Error(action.reason) : null,
      };

    case 'STREAM_ERROR':
      return {
        ...state,
        isStreaming: false,
        status: 'error',
        error: action.error,
      };

    case 'RESET':
      return initialState;

    default:
      return state;
  }
}

export function useAgenticStream(initial?: Partial<AgenticStreamState>) {
  const [state, dispatch] = useReducer(agenticStreamReducer, {
    ...initialState,
    ...initial,
  });

  const abortControllerRef = useRef<AbortController | null>(null);

  const startStream = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }
    abortControllerRef.current = new AbortController();
    dispatch({ type: 'START_STREAM' });
    return abortControllerRef.current.signal;
  }, []);

  const feedChunk = useCallback((chunk: StreamChunk) => {
    dispatch({ type: 'FEED_CHUNK', chunk });
  }, []);

  const approveTool = useCallback((toolCallId: string) => {
    dispatch({ type: 'APPROVE_TOOL', toolCallId });
  }, []);

  const rejectTool = useCallback((toolCallId: string, reason?: string) => {
    dispatch({ type: 'REJECT_TOOL', toolCallId, reason });
  }, []);

  const finishStream = useCallback(() => {
    dispatch({ type: 'FINISH_STREAM' });
  }, []);

  const abortStream = useCallback((reason?: string) => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort(reason);
      abortControllerRef.current = null;
    }
    dispatch({ type: 'ABORT_STREAM', reason });
  }, []);

  const reset = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    dispatch({ type: 'RESET' });
  }, []);

  return {
    ...state,
    startStream,
    feedChunk,
    approveTool,
    rejectTool,
    finishStream,
    abortStream,
    reset,
  };
}
