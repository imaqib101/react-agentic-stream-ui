import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import {
  parseDomain,
  extractCitations,
  useStreamCitations,
} from '../src/hooks/useStreamCitations';

describe('useStreamCitations & extractCitations', () => {
  describe('parseDomain', () => {
    it('extracts domain correctly from http and https URLs', () => {
      expect(parseDomain('https://www.example.com/path?query=1')).toBe('example.com');
      expect(parseDomain('http://docs.github.com/en/rest')).toBe('docs.github.com');
      expect(parseDomain('developer.mozilla.org/en-US')).toBe('developer.mozilla.org');
    });

    it('returns undefined for empty or invalid inputs', () => {
      expect(parseDomain(undefined)).toBeUndefined();
      expect(parseDomain('')).toBeUndefined();
    });
  });

  describe('extractCitations', () => {
    it('returns empty array when text has no citations', () => {
      expect(extractCitations('No citations here.')).toEqual([]);
      expect(extractCitations('')).toEqual([]);
    });

    it('extracts XML style citations with attributes and body snippet', () => {
      const text = `
According to the official specs:
<citation id="cite-1" title="React Docs" url="https://react.dev" verified="true" number="1">
React lets you build user interfaces out of individual pieces called components.
</citation>
And further info.
      `;

      const result = extractCitations(text);
      expect(result).toHaveLength(1);
      expect(result[0]).toEqual({
        id: 'cite-1',
        number: 1,
        title: 'React Docs',
        url: 'https://react.dev',
        domain: 'react.dev',
        snippet: 'React lets you build user interfaces out of individual pieces called components.',
        isVerified: true,
      });
    });

    it('extracts markdown footnote references', () => {
      const text = `
Agentic workflows improve task automation[^1]. Memory persistence is also key[^2].

[^1]: https://arxiv.org/abs/2308.00352 "Autonomous Agents"
[^2]: https://github.com/imaqib101/agentic-tool-orchestrator
      `;

      const result = extractCitations(text);
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('1');
      expect(result[0].number).toBe(1);
      expect(result[0].title).toBe('Autonomous Agents');
      expect(result[0].url).toBe('https://arxiv.org/abs/2308.00352');
      expect(result[0].domain).toBe('arxiv.org');

      expect(result[1].id).toBe('2');
      expect(result[1].title).toBe('Source 2');
      expect(result[1].url).toBe('https://github.com/imaqib101/agentic-tool-orchestrator');
      expect(result[1].domain).toBe('github.com');
    });

    it('deduplicates citations with the same id', () => {
      const text = `
<citation id="dup-1" title="First" url="https://one.com">Snippet 1</citation>
<citation id="dup-1" title="Second" url="https://two.com">Snippet 2</citation>
      `;

      const result = extractCitations(text);
      expect(result).toHaveLength(1);
      expect(result[0].title).toBe('First');
    });
  });

  describe('useStreamCitations hook', () => {
    it('manages initial and manual citations', () => {
      const initial = [
        { id: 'c-1', number: 1, title: 'Initial Source', url: 'https://example.com' },
      ];

      const { result } = renderHook(() =>
        useStreamCitations(undefined, { initialCitations: initial })
      );

      expect(result.current.hasCitations).toBe(true);
      expect(result.current.totalCount).toBe(1);
      expect(result.current.citations[0].title).toBe('Initial Source');
      expect(result.current.citationMap.get('c-1')?.title).toBe('Initial Source');

      // Add citation
      act(() => {
        result.current.addCitation({
          id: 'c-2',
          number: 2,
          title: 'Manual Source',
          url: 'https://manual.org',
        });
      });

      expect(result.current.totalCount).toBe(2);
      expect(result.current.citationMap.has('c-2')).toBe(true);

      // Remove citation
      act(() => {
        result.current.removeCitation('c-1');
      });

      expect(result.current.totalCount).toBe(1);
      expect(result.current.citationMap.has('c-1')).toBe(false);

      // Clear citations
      act(() => {
        result.current.clearCitations();
      });

      expect(result.current.totalCount).toBe(0);
      expect(result.current.hasCitations).toBe(false);
    });

    it('auto-extracts citations from streaming text and triggers onCitationFound callback', () => {
      const onCitationFound = vi.fn();
      let streamText = 'Waiting for sources...';

      const { result, rerender } = renderHook(
        ({ text }) =>
          useStreamCitations(text, {
            autoExtract: true,
            onCitationFound,
          }),
        { initialProps: { text: streamText } }
      );

      expect(result.current.hasCitations).toBe(false);
      expect(onCitationFound).not.toHaveBeenCalled();

      // Streaming chunk arrives containing citation
      streamText += `\n<citation id="src-1" title="Vite Guide" url="https://vite.dev">Next Gen Tooling</citation>`;
      rerender({ text: streamText });

      expect(result.current.hasCitations).toBe(true);
      expect(result.current.totalCount).toBe(1);
      expect(onCitationFound).toHaveBeenCalledTimes(1);
      expect(onCitationFound).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'src-1',
          title: 'Vite Guide',
          domain: 'vite.dev',
        })
      );
    });
  });
});
