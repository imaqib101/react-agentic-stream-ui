import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AgentPlanChecklist } from '../src/components/AgentPlanChecklist';
import { PlanStep } from '../src/types';

describe('AgentPlanChecklist', () => {
  const mockSteps: PlanStep[] = [
    {
      id: 'step-1',
      title: 'Analyze Repository',
      status: 'completed',
      durationMs: 850,
      description: 'Scanned 45 files and identified dependencies.',
      substeps: [
        { id: 'sub-1', title: 'Parse package.json', status: 'completed' },
        { id: 'sub-2', title: 'Build AST', status: 'completed' },
      ],
    },
    {
      id: 'step-2',
      title: 'Generate Component Architecture',
      status: 'in_progress',
      description: 'Drafting unified interfaces and types.',
    },
    {
      id: 'step-3',
      title: 'Run Verification Test Suite',
      status: 'pending',
    },
  ];

  it('renders empty state when steps array is empty', () => {
    render(<AgentPlanChecklist steps={[]} />);

    expect(screen.getByTestId('agent-plan-checklist')).toBeDefined();
    expect(screen.getByTestId('plan-empty-state')).toBeDefined();
    expect(screen.getByText('No steps in plan.')).toBeDefined();
  });

  it('renders plan header, running indicator, and step summary badge', () => {
    render(
      <AgentPlanChecklist
        steps={mockSteps}
        title="Agent Execution Tasks"
        isRunning={true}
      />
    );

    expect(screen.getByText('Agent Execution Tasks')).toBeDefined();
    expect(screen.getByTestId('plan-running-indicator')).toBeDefined();
    expect(screen.getByTestId('plan-summary-badge').textContent).toBe('1 of 3 completed');
    expect(screen.getByTestId('plan-progress-bar')).toBeDefined();
  });

  it('renders all steps with titles and proper status indicators', () => {
    render(<AgentPlanChecklist steps={mockSteps} />);

    expect(screen.getByText('Analyze Repository')).toBeDefined();
    expect(screen.getByText('Generate Component Architecture')).toBeDefined();
    expect(screen.getByText('Run Verification Test Suite')).toBeDefined();

    expect(screen.getByTestId('status-icon-completed')).toBeDefined();
    expect(screen.getByTestId('status-icon-in_progress')).toBeDefined();
    expect(screen.getByTestId('status-icon-pending')).toBeDefined();

    // Check duration rendering
    expect(screen.getByTestId('step-duration-step-1').textContent).toBe('850ms');
  });

  it('toggles expansion of description and substeps on step click', () => {
    const onStepClick = vi.fn();
    render(
      <AgentPlanChecklist
        steps={mockSteps}
        onStepClick={onStepClick}
      />
    );

    // Initially details are not visible
    expect(screen.queryByTestId('step-details-step-1')).toBeNull();

    // Click step row to expand
    const stepRow = screen.getByTestId('step-title-step-1');
    fireEvent.click(stepRow);

    expect(onStepClick).toHaveBeenCalledWith(mockSteps[0]);
    expect(screen.getByTestId('step-details-step-1')).toBeDefined();
    expect(screen.getByText('Scanned 45 files and identified dependencies.')).toBeDefined();
    expect(screen.getByText('Parse package.json')).toBeDefined();
    expect(screen.getByText('Build AST')).toBeDefined();

    // Click again to collapse
    fireEvent.click(stepRow);
    expect(screen.queryByTestId('step-details-step-1')).toBeNull();
  });

  it('supports defaultExpandedStepIds prop', () => {
    render(
      <AgentPlanChecklist
        steps={mockSteps}
        defaultExpandedStepIds={['step-1']}
      />
    );

    expect(screen.getByTestId('step-details-step-1')).toBeDefined();
    expect(screen.getByText('Scanned 45 files and identified dependencies.')).toBeDefined();
  });

  it('handles interactive status toggle button and fires onStepToggle', () => {
    const onStepToggle = vi.fn();
    render(
      <AgentPlanChecklist
        steps={mockSteps}
        interactive={true}
        onStepToggle={onStepToggle}
      />
    );

    const toggleBtn1 = screen.getByTestId('step-toggle-step-1');
    fireEvent.click(toggleBtn1);
    // completed -> pending
    expect(onStepToggle).toHaveBeenCalledWith('step-1', 'pending');

    const toggleBtn3 = screen.getByTestId('step-toggle-step-3');
    fireEvent.click(toggleBtn3);
    // pending -> completed
    expect(onStepToggle).toHaveBeenCalledWith('step-3', 'completed');
  });

  it('renders completed state badge when all steps are completed', () => {
    const completedSteps: PlanStep[] = [
      { id: '1', title: 'Step 1', status: 'completed' },
      { id: '2', title: 'Step 2', status: 'skipped' },
    ];
    render(<AgentPlanChecklist steps={completedSteps} />);

    expect(screen.getByTestId('plan-summary-badge').textContent).toBe('Completed');
  });

  it('renders failure badge when a step has failed', () => {
    const failedSteps: PlanStep[] = [
      { id: '1', title: 'Step 1', status: 'failed' },
      { id: '2', title: 'Step 2', status: 'pending' },
    ];
    render(<AgentPlanChecklist steps={failedSteps} />);

    expect(screen.getByTestId('plan-summary-badge').textContent).toBe('1 failed');
  });
});
