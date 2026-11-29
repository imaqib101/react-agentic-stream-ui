import { useMemo, useState, useCallback, useEffect, useRef } from 'react';
import { AgentCitation } from '../types';

/**
 * Extracts and cleans hostname domain from a given URL string.
 */
export function parseDomain(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.hostname.replace(/^www\./i, '');
  } catch {
    const match = url.match(/^(?:https?:\/\/)?(?:www\.)?([^\/\s?#]+)/i);
    return match ? match[1] : undefined;
  }
}

function getAttribute(attrs: string, name: string): string | null {
  const regex = new RegExp(`${name}=["']([^"']*)["']`, 'i');
  const match = regex.exec(attrs);
  return match ? match[1] : null;
}

/**
 * Parses streaming content and extracts citations enclosed in:
 * <citation id="..." title="..." url="..." snippet="..." verified="...">...</citation>
 * or markdown footnotes:
 * [^1]: https://example.com "Optional Title"
 */
export function extractCitations(rawText: string): AgentCitation[] {
  if (!rawText) return [];

  const citations: AgentCitation[] = [];
  const seenIds = new Set<string>();

  // 1. XML / tag pattern
  const tagRegex = /<citation\s+([^>]*?)(?:\/>|>([\s\S]*?)(?:<\/citation>|$))/gi;
  let tagMatch: RegExpExecArray | null;

  while ((tagMatch = tagRegex.exec(rawText)) !== null) {
    const attrString = tagMatch[1];
    const innerBody = tagMatch[2]?.trim();

    const id =
      getAttribute(attrString, 'id') ||
      getAttribute(attrString, 'identifier') ||
      `cite_${citations.length + 1}`;

    if (!seenIds.has(id)) {
      seenIds.add(id);
      const url = getAttribute(attrString, 'url') || undefined;
      const numStr = getAttribute(attrString, 'number') || getAttribute(attrString, 'index');
      const number = numStr ? parseInt(numStr, 10) : citations.length + 1;
      const title =
        getAttribute(attrString, 'title') ||
        getAttribute(attrString, 'name') ||
        `Source ${number}`;
      const domain = getAttribute(attrString, 'domain') || parseDomain(url);
      const isVerified =
        getAttribute(attrString, 'verified') === 'true' ||
        getAttribute(attrString, 'isVerified') === 'true';
      const snippet =
        innerBody || getAttribute(attrString, 'snippet') || undefined;

      citations.push({
        id,
        number: isNaN(number) ? undefined : number,
        title,
        url,
        domain,
        snippet,
        isVerified,
      });
    }
  }

  // 2. Markdown footnote references: [^1]: https://example.com "Title"
  const footnoteRegex = /\[\^(\w+)\]:\s*([^\s"]+)(?:\s+"([^"]+)")?/gi;
  let fnMatch: RegExpExecArray | null;

  while ((fnMatch = footnoteRegex.exec(rawText)) !== null) {
    const fnId = fnMatch[1];
    const url = fnMatch[2];
    const title = fnMatch[3] || `Source ${fnId}`;

    if (!seenIds.has(fnId)) {
      seenIds.add(fnId);
      const parsedNum = parseInt(fnId, 10);
      citations.push({
        id: fnId,
        number: isNaN(parsedNum) ? undefined : parsedNum,
        title,
        url,
        domain: parseDomain(url),
      });
    }
  }

  return citations;
}

export interface UseStreamCitationsOptions {
  /** Initial citations provided upfront or streamed from an external metadata channel */
  initialCitations?: AgentCitation[];
  /** Whether to automatically scan and parse citations from streamText. Defaults to true. */
  autoExtract?: boolean;
  /** Optional callback fired when new citations are detected */
  onCitationFound?: (citation: AgentCitation) => void;
}

export interface UseStreamCitationsResult {
  citations: AgentCitation[];
  citationMap: Map<string, AgentCitation>;
  addCitation: (citation: AgentCitation) => void;
  removeCitation: (id: string) => void;
  clearCitations: () => void;
  totalCount: number;
  hasCitations: boolean;
}

export function useStreamCitations(
  streamText?: string,
  options: UseStreamCitationsOptions = {}
): UseStreamCitationsResult {
  const { initialCitations = [], autoExtract = true, onCitationFound } = options;

  const [manualCitations, setManualCitations] = useState<AgentCitation[]>(initialCitations);
  const prevCountRef = useRef<number>(0);

  const extractedCitations = useMemo(() => {
    if (!autoExtract || !streamText) return [];
    return extractCitations(streamText);
  }, [autoExtract, streamText]);

  const addCitation = useCallback((citation: AgentCitation) => {
    setManualCitations((prev) => {
      const idx = prev.findIndex((c) => c.id === citation.id);
      if (idx >= 0) {
        return prev.map((c, i) => (i === idx ? { ...c, ...citation } : c));
      }
      return [...prev, citation];
    });
  }, []);

  const removeCitation = useCallback((id: string) => {
    setManualCitations((prev) => prev.filter((c) => c.id !== id));
  }, []);

  const clearCitations = useCallback(() => {
    setManualCitations([]);
  }, []);

  // Merge manual and extracted citations, preserving uniqueness by ID
  const citations = useMemo(() => {
    const map = new Map<string, AgentCitation>();
    for (const c of manualCitations) {
      map.set(c.id, c);
    }
    for (const c of extractedCitations) {
      if (!map.has(c.id)) {
        map.set(c.id, c);
      } else {
        // Merge extracted details with existing
        const existing = map.get(c.id)!;
        map.set(c.id, { ...existing, ...c });
      }
    }
    return Array.from(map.values());
  }, [manualCitations, extractedCitations]);

  const citationMap = useMemo(() => {
    const map = new Map<string, AgentCitation>();
    for (const c of citations) {
      map.set(c.id, c);
    }
    return map;
  }, [citations]);

  useEffect(() => {
    if (onCitationFound && citations.length > prevCountRef.current) {
      for (let i = prevCountRef.current; i < citations.length; i++) {
        onCitationFound(citations[i]);
      }
    }
    prevCountRef.current = citations.length;
  }, [citations, onCitationFound]);

  return {
    citations,
    citationMap,
    addCitation,
    removeCitation,
    clearCitations,
    totalCount: citations.length,
    hasCitations: citations.length > 0,
  };
}
