import React, { useState, useCallback, useMemo } from 'react';
import { PlanStep, PlanStepStatus } from '../types';

export interface UseAgentPlanOptions {
  /** Initial plan steps. */
  initialSteps?: PlanStep[];
}

export interface UseAgentPlanResult {
  /** Array of current plan steps. */
  steps: PlanStep[];
  /** First step currently marked 'in_progress', or null. */
  activeStep: PlanStep | null;
  /** Index of the active step in the steps array (-1 if none active). */
  activeStepIndex: number;
  /** Number of steps with status 'completed'. */
  completedCount: number;
  /** Number of steps with status 'failed'. */
  failedCount: number;
  /** Total number of steps. */
  totalCount: number;
  /** Progress percentage rounded to nearest integer (0-100). */
  progressPercent: number;
  /** True when totalCount > 0 and all steps are completed or skipped. */
  isComplete: boolean;
  /** True if any step has status 'failed'. */
  hasFailed: boolean;
  /** Replace or update the entire list of steps. */
  setSteps: React.Dispatch<React.SetStateAction<PlanStep[]>>;
  /** Append a new step to the plan. */
  addStep: (step: PlanStep) => void;
  /** Update the status and optional details of a specific step by id. */
  setStepStatus: (
    id: string,
    status: PlanStepStatus,
    details?: { durationMs?: number; description?: string }
  ) => void;
  /** Advance plan execution: marks current active step as completed and promotes next pending step to in_progress. */
  advanceStep: (durationMs?: number) => void;
  /** Mark a step as failed (defaults to currently active step). */
  failStep: (id?: string, errorDescription?: string) => void;
  /** Mark a step as skipped (defaults to currently active step). */
  skipStep: (id?: string) => void;
  /** Reset the plan steps to the provided array or the initial steps. */
  resetPlan: (newSteps?: PlanStep[]) => void;
}

export function useAgentPlan(options: UseAgentPlanOptions = {}): UseAgentPlanResult {
  const { initialSteps = [] } = options;
  const [steps, setSteps] = useState<PlanStep[]>(() => [...initialSteps]);

  const activeStepIndex = useMemo(
    () => steps.findIndex((step) => step.status === 'in_progress'),
    [steps]
  );

  const activeStep = useMemo(
    () => (activeStepIndex >= 0 ? steps[activeStepIndex] : null),
    [steps, activeStepIndex]
  );

  const completedCount = useMemo(
    () => steps.filter((step) => step.status === 'completed').length,
    [steps]
  );

  const failedCount = useMemo(
    () => steps.filter((step) => step.status === 'failed').length,
    [steps]
  );

  const totalCount = steps.length;

  const progressPercent = useMemo(() => {
    if (totalCount === 0) return 0;
    const resolved = steps.filter(
      (s) => s.status === 'completed' || s.status === 'skipped'
    ).length;
    return Math.min(100, Math.round((resolved / totalCount) * 100));
  }, [steps, totalCount]);

  const isComplete = useMemo(
    () => totalCount > 0 && steps.every((s) => s.status === 'completed' || s.status === 'skipped'),
    [steps, totalCount]
  );

  const hasFailed = useMemo(
    () => steps.some((s) => s.status === 'failed'),
    [steps]
  );

  const addStep = useCallback((step: PlanStep) => {
    setSteps((prev) => [...prev, step]);
  }, []);

  const setStepStatus = useCallback(
    (
      id: string,
      status: PlanStepStatus,
      details?: { durationMs?: number; description?: string }
    ) => {
      setSteps((prev) =>
        prev.map((step) => {
          if (step.id !== id) return step;
          return {
            ...step,
            status,
            ...(details?.durationMs !== undefined && { durationMs: details.durationMs }),
            ...(details?.description !== undefined && { description: details.description }),
          };
        })
      );
    },
    []
  );

  const advanceStep = useCallback(
    (durationMs?: number) => {
      setSteps((prev) => {
        const currentActiveIdx = prev.findIndex((s) => s.status === 'in_progress');
        if (currentActiveIdx >= 0) {
          const next = [...prev];
          next[currentActiveIdx] = {
            ...next[currentActiveIdx],
            status: 'completed',
            ...(durationMs !== undefined && { durationMs }),
          };
          const nextPendingIdx = next.findIndex(
            (s, idx) => idx > currentActiveIdx && s.status === 'pending'
          );
          if (nextPendingIdx >= 0) {
            next[nextPendingIdx] = { ...next[nextPendingIdx], status: 'in_progress' };
          } else {
            const anyPendingIdx = next.findIndex((s) => s.status === 'pending');
            if (anyPendingIdx >= 0) {
              next[anyPendingIdx] = { ...next[anyPendingIdx], status: 'in_progress' };
            }
          }
          return next;
        }

        const firstPendingIdx = prev.findIndex((s) => s.status === 'pending');
        if (firstPendingIdx >= 0) {
          const next = [...prev];
          next[firstPendingIdx] = { ...next[firstPendingIdx], status: 'in_progress' };
          return next;
        }

        return prev;
      });
    },
    []
  );

  const failStep = useCallback(
    (id?: string, errorDescription?: string) => {
      setSteps((prev) => {
        const targetId = id ?? prev.find((s) => s.status === 'in_progress')?.id;
        if (!targetId) return prev;
        return prev.map((step) => {
          if (step.id !== targetId) return step;
          return {
            ...step,
            status: 'failed',
            ...(errorDescription ? { description: errorDescription } : {}),
          };
        });
      });
    },
    []
  );

  const skipStep = useCallback(
    (id?: string) => {
      setSteps((prev) => {
        const targetId = id ?? prev.find((s) => s.status === 'in_progress')?.id;
        if (!targetId) return prev;
        return prev.map((step) => {
          if (step.id !== targetId) return step;
          return { ...step, status: 'skipped' };
        });
      });
    },
    []
  );

  const resetPlan = useCallback(
    (newSteps?: PlanStep[]) => {
      setSteps(newSteps ? [...newSteps] : [...initialSteps]);
    },
    [initialSteps]
  );

  return {
    steps,
    activeStep,
    activeStepIndex,
    completedCount,
    failedCount,
    totalCount,
    progressPercent,
    isComplete,
    hasFailed,
    setSteps,
    addStep,
    setStepStatus,
    advanceStep,
    failStep,
    skipStep,
    resetPlan,
  };
}
