# ⚡ @imaqib101/react-agentic-stream-ui

[![CI](https://github.com/imaqib101/react-agentic-stream-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/imaqib101/react-agentic-stream-ui/actions)
[![npm version](https://img.shields.io/badge/npm-v1.0.0-blue?style=flat-square&logo=npm)](https://github.com/imaqib101/react-agentic-stream-ui)
[![React 18 & 19 Ready](https://img.shields.io/badge/React-18%20%7C%2019-61dafb?style=flat-square&logo=react)](https://react.dev)
[![TypeScript 5.x](https://img.shields.io/badge/TypeScript-5.6-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg?style=flat-square)](LICENSE)

> **Composable React component primitives & streaming state hooks for generative AI copilots, real-time tool-call visualizations, thought logs, and human-in-the-loop approvals.**

---

## 🎯 Motivation

Building next-generation generative AI interfaces requires handling complex streaming states:
1. **Interleaved Text & Reasoning:** Displaying token streams while isolating scratchpad/thought processes.
2. **Dynamic Tool Execution:** Rendering multi-step tool calls, streaming argument deltas, and visual outputs with execution latencies.
3. **Human-in-the-loop (HITL) Guardrails:** Enabling developers to gate critical tool operations behind interactive approval dialogs.

`react-agentic-stream-ui` provides lightweight, headless and styled UI primitives designed to bridge autonomous AI backends with modern React frontend UX.

---

## 📦 Installation

```bash
npm install @imaqib101/react-agentic-stream-ui
# or
pnpm add @imaqib101/react-agentic-stream-ui
# or
yarn add @imaqib101/react-agentic-stream-ui
```

---

## 🚀 Key Primitives & Usage

### 1. `useAgenticStream` Hook
Reduces chunked server-sent events or WebSocket tokens into a clean, predictable state machine.

```tsx
import { useAgenticStream, TokenStreamRenderer, ToolCallCard } from '@imaqib101/react-agentic-stream-ui';

function AgentChat() {
  const {
    tokens,
    thought,
    toolCalls,
    isStreaming,
    feedChunk,
    startStream,
    approveTool,
    rejectTool,
  } = useAgenticStream();

  // Connect to backend SSE / fetch stream
  const runPrompt = async (prompt: string) => {
    startStream();
    const res = await fetch('/api/agent', {
      method: 'POST',
      body: JSON.stringify({ prompt }),
    });

    const reader = res.body?.getReader();
    // Feed parsed chunks into state machine
    // feedChunk({ type: 'token', content: '...' });
    // feedChunk({ type: 'tool_call_start', toolCallId: '1', toolName: 'sql_exec' });
  };

  return (
    <div className="agent-container">
      <AgentReasoningAccordion thought={thought} isStreaming={isStreaming} />

      <TokenStreamRenderer tokens={tokens} isStreaming={isStreaming} />

      <div className="tools-list">
        {toolCalls.map((tc) => (
          <ToolCallCard
            key={tc.id}
            toolCall={tc}
            onApprove={approveTool}
            onReject={rejectTool}
          />
        ))}
      </div>
    </div>
  );
}
```

---

### 2. `HumanInTheLoopApproval`
Interactive UI gatekeeper component for high-stakes tool invocations (e.g. database deletions, payment triggers, email transmissions).

```tsx
import { HumanInTheLoopApproval } from '@imaqib101/react-agentic-stream-ui';

<HumanInTheLoopApproval
  toolCallId="call_tx99"
  toolName="transfer_funds"
  proposedArguments={{ recipient: "vendor@corp.internal", amount: 4500 }}
  onApprove={(id) => handleExecute(id)}
  onReject={(id, reason) => handleCancel(id, reason)}
  title="Financial Action Confirmation"
/>
```

---

### 3. `AgentReasoningAccordion`
Collapsible reasoning and chain-of-thought accordion for deep reasoning models (Claude extended thinking, DeepSeek-R1, OpenAI o1/o3-mini). Features live streaming indicator, auto-expansion, duration formatting, word count, and clipboard copy:

```tsx
import { AgentReasoningAccordion } from '@imaqib101/react-agentic-stream-ui';

<AgentReasoningAccordion
  thought={stream.thought}
  isStreaming={stream.isStreaming}
  durationMs={2450}
  title="Autonomous Plan & Reasoning"
  showWordCount={true}
/>
```

---

### 4. `ToolCallTimeline`
Visualize multi-step agentic execution traces in a connected step-by-step timeline, complete with execution durations, expandable argument/output inspectors, and embedded action triggers:

```tsx
import { ToolCallTimeline } from '@imaqib101/react-agentic-stream-ui';

<ToolCallTimeline
  toolCalls={stream.toolCalls}
  activeToolCallId="call_active"
  onApprove={(id) => stream.approveTool(id)}
  onReject={(id) => stream.rejectTool(id, 'User rejected step')}
/>
```

---

### 5. `useStreamArtifacts` & `ArtifactCard`
Extract and render structured code and markdown artifacts generated during streaming (supporting `<artifact>` and `<antArtifact>` tags), even before the stream closes:

```tsx
import { useStreamArtifacts, ArtifactCard } from '@imaqib101/react-agentic-stream-ui';

function CopilotArtifactsView({ rawStream }: { rawStream: string }) {
  const { artifacts, latestArtifact } = useStreamArtifacts(rawStream, true);

  return (
    <div>
      {artifacts.map((art) => (
        <ArtifactCard key={art.id} artifact={art} />
      ))}
    </div>
  );
}
```

---

### 6. `AgentSuggestionList`
Render interactive follow-up prompt chips, quick action cards, or next steps once an agent turn completes or awaits user guidance:

```tsx
import { AgentSuggestionList, AgentSuggestionItem } from '@imaqib101/react-agentic-stream-ui';

const suggestions: AgentSuggestionItem[] = [
  {
    id: 'tests',
    label: 'Generate Unit Tests',
    description: 'Add 100% branch coverage with Vitest',
    category: 'Testing',
  },
  {
    id: 'explain',
    label: 'Explain Architecture',
    description: 'Break down data flow and state machine',
    category: 'Docs',
  },
];

<AgentSuggestionList
  suggestions={suggestions}
  variant="cards" // 'chips' | 'cards' | 'list'
  title="Suggested Next Steps"
  disabled={stream.isStreaming}
  onSelect={(item) => handleUserPrompt(typeof item === 'string' ? item : item.label)}
/>
```

---

### 7. `consumeAgentStream` SSE & Fetch Utility
Streamline consuming SSE or chunked fetch responses into `useAgenticStream` with zero boilerplate, handling line buffers, event prefixes, comments, and AbortSignals:

```tsx
import { useAgenticStream, consumeAgentStream } from '@imaqib101/react-agentic-stream-ui';

const stream = useAgenticStream();

const handleQuery = async (prompt: string) => {
  const signal = stream.startStream();

  const response = await fetch('/api/copilot-chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ prompt }),
    signal,
  });

  await consumeAgentStream(response, {
    signal,
    onChunk: (chunk) => stream.feedChunk(chunk),
    onError: (err) => console.error('Stream error:', err),
    onComplete: () => stream.finishStream(),
  });
};
```

---

### 8. `StreamScrollContainer` & `useStreamAutoScroll`
Automatically pin chat and token streams to the viewport bottom as new content arrives, while seamlessly disengaging when the user scrolls up to review prior reasoning or tool outputs:

```tsx
import { StreamScrollContainer, TokenStreamRenderer, useAgenticStream } from '@imaqib101/react-agentic-stream-ui';

function AgentChatViewport() {
  const stream = useAgenticStream();

  return (
    <StreamScrollContainer
      scrollDependency={stream.tokens}
      threshold={48}
      showScrollButton={true}
      style={{ height: '500px' }}
    >
      <TokenStreamRenderer tokens={stream.tokens} isStreaming={stream.isStreaming} />
    </StreamScrollContainer>
  );
}
```

---

### 9. `AgentStatusBar` (or `StreamStatusBar`)
Unified status header and lifecycle control bar rendering agent execution state (`idle`, `streaming`, `awaiting_approval`, `completed`, `error`, `aborted`), step badges, active/waiting tool metrics, token stats, and built-in stop / retry / reset buttons:

```tsx
import { AgentStatusBar, useAgenticStream } from '@imaqib101/react-agentic-stream-ui';

function CopilotControlHeader() {
  const stream = useAgenticStream();

  return (
    <AgentStatusBar
      status={stream.status}
      isStreaming={stream.isStreaming}
      stepCount={stream.stepCount}
      toolCalls={stream.toolCalls}
      tokens={stream.tokens}
      error={stream.error}
      onAbort={() => stream.abortStream('Aborted by user')}
      onRetry={() => handleRetryPrompt()}
      onReset={stream.reset}
      showStepCount={true}
      showToolSummary={true}
      showTokenCount={true}
    />
  );
}
```

### 8. `AgentCitationList` & `useStreamCitations`
Extract and render grounded search and RAG citations embedded within streaming agent tokens or received as structured metadata.

```tsx
import {
  useStreamCitations,
  AgentCitationList,
} from '@imaqib101/react-agentic-stream-ui';

function CopilotCitationFeed({ streamText }: { streamText: string }) {
  const { citations, totalCount } = useStreamCitations(streamText, {
    autoExtract: true,
  });

  return (
    <AgentCitationList
      citations={citations}
      layout="compact"
      title="Verified Sources"
      collapsible={true}
      maxVisible={4}
      onCitationClick={(cite) => console.log('Opened source:', cite.url)}
    />
  );
}
```

### 10. `AgentPlanChecklist` & `useAgentPlan`
Render structured multi-step execution plans and hierarchical task progress with interactive checkboxes, substeps, execution durations, and progress bars:

```tsx
import {
  AgentPlanChecklist,
  useAgentPlan,
} from '@imaqib101/react-agentic-stream-ui';

function CopilotPlanTracker() {
  const { steps, isRunning, progressPercent, advanceStep, failStep } = useAgentPlan({
    initialSteps: [
      { id: '1', title: 'Repository code analysis', status: 'completed', durationMs: 420 },
      { id: '2', title: 'Synthesize TypeScript types', status: 'in_progress' },
      { id: '3', title: 'Execute verification suite', status: 'pending' },
    ],
  });

  return (
    <AgentPlanChecklist
      steps={steps}
      title="Execution Plan"
      isRunning={isRunning}
      showProgress={true}
      interactive={true}
      onStepClick={(step) => console.log('Selected step:', step.id)}
      onStepToggle={(id, nextStatus) => console.log(`Step ${id} set to ${nextStatus}`)}
    />
  );
}
```


---

## 🧪 Testing & Quality Suite

Tested with **Vitest** and **@testing-library/react**:

```bash
# Run unit tests
npm test

# Type checking
npm run typecheck

# Production build
npm run build
```

---

## 👤 Author & Maintainer

**Mohammed Aqib**  
- GitHub: [@imaqib101](https://github.com/imaqib101)  
- Location: Bengaluru, India  
- Focus: Senior Full-Stack & Frontend Architecture (React, Vue 3, TypeScript, Distributed Systems)

---

## 📄 License

MIT © [Mohammed Aqib](https://github.com/imaqib101)
