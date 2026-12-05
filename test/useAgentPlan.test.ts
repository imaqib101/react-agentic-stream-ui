import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useAgentPlan } from '../src/hooks/useAgentPlan';
import { PlanStep } from '../src/types';

describe('useAgentPlan', () => {
  const sampleSteps: PlanStep[] = [
    { id: 'step-1', title: 'Parse query', status: 'completed', durationMs: 120 },
    { id: 'step-2', title: 'Search documents', status: 'in_progress' },
    { id: 'step-3', title: 'Synthesize answer', status: 'pending' },
  ];

  it('initializes with empty state by default', () => {
    const { result } = renderHook(() => useAgentPlan());

    expect(result.current.steps).toEqual([]);
    expect(result.current.activeStep).toBeNull();
    expect(result.current.activeStepIndex).toBe(-1);
    expect(result.current.completedCount).toBe(0);
    expect(result.current.totalCount).toBe(0);
    expect(result.current.progressPercent).toBe(0);
    expect(result.current.isComplete).toBe(false);
    expect(result.current.hasFailed).toBe(false);
  });

  it('correctly derives metrics from initial steps', () => {
    const { result } = renderHook(() => useAgentPlan({ initialSteps: sampleSteps }));

    expect(result.current.steps).toHaveLength(3);
    expect(result.current.activeStep?.id).toBe('step-2');
    expect(result.current.activeStepIndex).toBe(1);
    expect(result.current.completedCount).toBe(1);
    expect(result.current.totalCount).toBe(3);
    // 1 completed of 3 = 33%
    expect(result.current.progressPercent).toBe(33);
    expect(result.current.isComplete).toBe(false);
    expect(result.current.hasFailed).toBe(false);
  });

  it('adds a new step with addStep', () => {
    const { result } = renderHook(() => useAgentPlan());

    act(() => {
      result.current.addStep({ id: 's1', title: 'Task 1', status: 'pending' });
    });

    expect(result.current.steps).toHaveLength(1);
    expect(result.current.steps[0].title).toBe('Task 1');
    expect(result.current.totalCount).toBe(1);
  });

  it('updates step status and metadata with setStepStatus', () => {
    const { result } = renderHook(() => useAgentPlan({ initialSteps: sampleSteps }));

    act(() => {
      result.current.setStepStatus('step-2', 'completed', {
        durationMs: 450,
        description: 'Found 4 documents',
      });
    });

    const updated = result.current.steps.find((s) => s.id === 'step-2');
    expect(updated?.status).toBe('completed');
    expect(updated?.durationMs).toBe(450);
    expect(updated?.description).toBe('Found 4 documents');
    expect(result.current.completedCount).toBe(2);
  });

  it('advances steps sequentially with advanceStep', () => {
    const steps: PlanStep[] = [
      { id: 's1', title: 'Step 1', status: 'pending' },
      { id: 's2', title: 'Step 2', status: 'pending' },
    ];
    const { result } = renderHook(() => useAgentPlan({ initialSteps: steps }));

    // When none active, advanceStep activates the first pending step
    act(() => {
      result.current.advanceStep();
    });
    expect(result.current.steps[0].status).toBe('in_progress');
    expect(result.current.steps[1].status).toBe('pending');
    expect(result.current.activeStep?.id).toBe('s1');

    // Advancing again marks s1 complete and activates s2
    act(() => {
      result.current.advanceStep(300);
    });
    expect(result.current.steps[0].status).toBe('completed');
    expect(result.current.steps[0].durationMs).toBe(300);
    expect(result.current.steps[1].status).toBe('in_progress');
    expect(result.current.activeStep?.id).toBe('s2');

    // Advancing again marks s2 complete and finishes plan
    act(() => {
      result.current.advanceStep(500);
    });
    expect(result.current.steps[1].status).toBe('completed');
    expect(result.current.activeStep).toBeNull();
    expect(result.current.isComplete).toBe(true);
    expect(result.current.progressPercent).toBe(100);
  });

  it('marks active or target step as failed with failStep', () => {
    const { result } = renderHook(() => useAgentPlan({ initialSteps: sampleSteps }));

    act(() => {
      result.current.failStep(undefined, 'Rate limit exceeded');
    });

    const failedStep = result.current.steps.find((s) => s.id === 'step-2');
    expect(failedStep?.status).toBe('failed');
    expect(failedStep?.description).toBe('Rate limit exceeded');
    expect(result.current.hasFailed).toBe(true);
    expect(result.current.failedCount).toBe(1);
  });

  it('skips a step and factors skipped into completion', () => {
    const { result } = renderHook(() => useAgentPlan({ initialSteps: sampleSteps }));

    act(() => {
      result.current.skipStep('step-2');
    });

    expect(result.current.steps.find((s) => s.id === 'step-2')?.status).toBe('skipped');
    // 1 completed + 1 skipped of 3 = 67%
    expect(result.current.progressPercent).toBe(67);
  });

  it('resets the plan with resetPlan', () => {
    const { result } = renderHook(() => useAgentPlan({ initialSteps: sampleSteps }));

    act(() => {
      result.current.setStepStatus('step-2', 'completed');
    });
    expect(result.current.completedCount).toBe(2);

    act(() => {
      result.current.resetPlan();
    });
    expect(result.current.completedCount).toBe(1);

    const custom: PlanStep[] = [{ id: 'new-1', title: 'Brand new', status: 'pending' }];
    act(() => {
      result.current.resetPlan(custom);
    });
    expect(result.current.steps).toHaveLength(1);
    expect(result.current.steps[0].id).toBe('new-1');
  });
});
