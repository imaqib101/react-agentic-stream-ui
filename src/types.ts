export type ToolExecutionStatus = 'idle' | 'pending' | 'executing' | 'requires_action' | 'completed' | 'failed';

export interface ToolCallState {
  id: string;
  name: string;
  arguments: string;
  parsedArguments?: Record<string, unknown>;
  output?: string;
  error?: string;
  status: ToolExecutionStatus;
  startedAt?: number;
  completedAt?: number;
}

export type StreamChunkType =
  | 'token'
  | 'thought'
  | 'tool_call_start'
  | 'tool_call_delta'
  | 'tool_call_requires_action'
  | 'tool_call_result'
  | 'citation'
  | 'step_finish'
  | 'error'
  | 'done';

export interface AgentCitation {
  id: string;
  number?: number;
  title: string;
  url?: string;
  domain?: string;
  snippet?: string;
  isVerified?: boolean;
}

export interface StreamChunk {
  type: StreamChunkType;
  content?: string;
  toolCallId?: string;
  toolName?: string;
  toolArguments?: string;
  toolResult?: string;
  citation?: AgentCitation;
  error?: string;
  timestamp?: number;
}

export interface AgenticStreamState {
  tokens: string;
  thought: string;
  toolCalls: ToolCallState[];
  citations?: AgentCitation[];
  isStreaming: boolean;
  status: 'idle' | 'streaming' | 'awaiting_approval' | 'completed' | 'error' | 'aborted';
  error: Error | null;
  /** Number of completed agent steps (incremented on each `step_finish` chunk). */
  stepCount: number;
}

export type PlanStepStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'skipped';

export interface PlanSubstep {
  id: string;
  title: string;
  status: PlanStepStatus;
}

export interface PlanStep {
  id: string;
  title: string;
  description?: string;
  status: PlanStepStatus;
  durationMs?: number;
  substeps?: PlanSubstep[];
}

