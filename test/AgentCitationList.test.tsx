import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AgentCitationList } from '../src/components/AgentCitationList';
import { AgentCitation } from '../src/types';

describe('AgentCitationList', () => {
  const mockCitations: AgentCitation[] = [
    {
      id: 'c1',
      number: 1,
      title: 'TypeScript Documentation',
      url: 'https://typescriptlang.org',
      domain: 'typescriptlang.org',
    },
    {
      id: 'c2',
      number: 2,
      title: 'React Documentation',
      url: 'https://react.dev',
      domain: 'react.dev',
    },
    {
      id: 'c3',
      number: 3,
      title: 'Vitest Guide',
      url: 'https://vitest.dev',
      domain: 'vitest.dev',
    },
  ];

  it('returns null when citations array is empty', () => {
    const { container } = render(<AgentCitationList citations={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('renders title, counter badge, and citation cards', () => {
    render(<AgentCitationList citations={mockCitations} title="Reference Sources" />);

    expect(screen.getByText('Reference Sources')).toBeDefined();
    expect(screen.getByTestId('citation-list-count').textContent).toBe('3');
    expect(screen.getByText('TypeScript Documentation')).toBeDefined();
    expect(screen.getByText('React Documentation')).toBeDefined();
    expect(screen.getByText('Vitest Guide')).toBeDefined();
  });

  it('supports collapsible accordion behavior', () => {
    render(
      <AgentCitationList
        citations={mockCitations}
        collapsible={true}
        defaultOpen={true}
      />
    );

    expect(screen.getByTestId('citation-items-container')).toBeDefined();
    const toggle = screen.getByTestId('citation-collapse-toggle');
    expect(toggle.textContent).toContain('Collapse');

    // Click to collapse
    fireEvent.click(screen.getByTestId('citation-list-header'));
    expect(screen.queryByTestId('citation-items-container')).toBeNull();

    // Click to expand again
    fireEvent.click(screen.getByTestId('citation-list-header'));
    expect(screen.getByTestId('citation-items-container')).toBeDefined();
  });

  it('limits visible items with maxVisible and shows more/less toggle', () => {
    render(
      <AgentCitationList
        citations={mockCitations}
        maxVisible={2}
      />
    );

    // Only 2 should be initially rendered in the container
    expect(screen.getByText('TypeScript Documentation')).toBeDefined();
    expect(screen.getByText('React Documentation')).toBeDefined();
    expect(screen.queryByText('Vitest Guide')).toBeNull();

    const showMoreBtn = screen.getByTestId('citation-show-more-button');
    expect(showMoreBtn.textContent).toContain('+ Show 1 more');

    // Click show more
    fireEvent.click(showMoreBtn);
    expect(screen.getByText('Vitest Guide')).toBeDefined();
    expect(showMoreBtn.textContent).toBe('Show less');

    // Click show less
    fireEvent.click(showMoreBtn);
    expect(screen.queryByText('Vitest Guide')).toBeNull();
  });

  it('supports compact layout', () => {
    render(<AgentCitationList citations={mockCitations} layout="compact" />);
    const container = screen.getByTestId('citation-items-container');
    expect(container.style.flexWrap).toBe('wrap');
  });

  it('forwards onCitationClick to child cards', () => {
    const handleCitationClick = vi.fn();
    render(
      <AgentCitationList
        citations={mockCitations}
        onCitationClick={handleCitationClick}
      />
    );

    fireEvent.click(screen.getByText('TypeScript Documentation'));
    expect(handleCitationClick).toHaveBeenCalledWith(mockCitations[0]);
  });
});
