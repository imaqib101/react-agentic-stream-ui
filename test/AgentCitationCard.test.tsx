import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { AgentCitationCard } from '../src/components/AgentCitationCard';
import { AgentCitation } from '../src/types';

describe('AgentCitationCard', () => {
  const mockCitation: AgentCitation = {
    id: 'cite-1',
    number: 1,
    title: 'MDN Web Docs',
    url: 'https://developer.mozilla.org/en-US/docs/Web/JavaScript',
    domain: 'developer.mozilla.org',
    snippet: 'JavaScript is a lightweight, interpreted, or just-in-time compiled programming language with first-class functions.',
    isVerified: true,
  };

  it('renders citation details, badge, domain, and snippet in default card layout', () => {
    render(<AgentCitationCard citation={mockCitation} />);

    expect(screen.getByTestId('citation-card-cite-1')).toBeDefined();
    expect(screen.getByText('1')).toBeDefined();
    expect(screen.getByText('MDN Web Docs')).toBeDefined();
    expect(screen.getByText('developer.mozilla.org')).toBeDefined();
    expect(screen.getByText('✓ Verified')).toBeDefined();
    expect(screen.getByTestId('citation-snippet')).toBeDefined();
  });

  it('toggles snippet expansion on button click', () => {
    render(<AgentCitationCard citation={mockCitation} />);

    const toggleBtn = screen.getByTestId('citation-toggle-snippet');
    expect(toggleBtn.textContent).toBe('Show more');

    fireEvent.click(toggleBtn);
    expect(toggleBtn.textContent).toBe('Show less');

    fireEvent.click(toggleBtn);
    expect(toggleBtn.textContent).toBe('Show more');
  });

  it('renders compact pill layout', () => {
    render(<AgentCitationCard citation={mockCitation} compact={true} />);

    const card = screen.getByTestId('citation-card-cite-1');
    expect(card.className).toContain('agentic-citation-compact');
    expect(screen.getByText('MDN Web Docs')).toBeDefined();
    expect(screen.getByText('· developer.mozilla.org')).toBeDefined();
  });

  it('triggers onClick handler when provided', () => {
    const handleClick = vi.fn();
    render(<AgentCitationCard citation={mockCitation} onClick={handleClick} />);

    const link = screen.getByTestId('citation-title-link');
    fireEvent.click(link);

    expect(handleClick).toHaveBeenCalledTimes(1);
    expect(handleClick).toHaveBeenCalledWith(mockCitation);
  });
});
