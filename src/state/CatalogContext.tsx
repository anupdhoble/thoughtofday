import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { OWNER_LIBRARY } from '../config/firebase.ts';
import { applyGlobal, fetchGlobalQuotes, type GlobalQuote } from '../lib/globalQuotes.ts';
import { load } from '../lib/storage.ts';
import { feedProvider } from '../providers/feed.ts';
import { LIBRARY } from '../providers/library.ts';
import { openDatasetProvider } from '../providers/openDataset.ts';
import { dedupe } from '../providers/registry.ts';
import type { Quote } from '../types.ts';

type SourceState = 'idle' | 'loading' | 'ready' | 'failed';

interface CatalogValue {
  /** Everything loaded so far, duplicates removed and the owner's edits applied. */
  quotes: Quote[];
  dataset: SourceState;
  feed: SourceState;
  /** Fetches the large open dataset; safe to call repeatedly. */
  loadDataset(): void;
  edits: GlobalQuote[];
  refreshEdits(): Promise<void>;
  find(id: string): Quote | undefined;
}

const CatalogContext = createContext<CatalogValue | null>(null);
export const useCatalog = () => useContext(CatalogContext)!;

export function CatalogProvider({ children }: { children: ReactNode }) {
  const [feedQuotes, setFeedQuotes] = useState<Quote[]>([]);
  const [setQuotes, setSetQuotes] = useState<Quote[]>([]);
  const [feed, setFeed] = useState<SourceState>('loading');
  const [dataset, setDataset] = useState<SourceState>('idle');
  const [edits, setEdits] = useState<GlobalQuote[]>(() => load<{ quotes: GlobalQuote[] } | null>('global', null)?.quotes ?? []);

  useEffect(() => {
    feedProvider.all().then((q) => { setFeedQuotes(q); setFeed('ready'); }, () => setFeed('failed'));
    if (OWNER_LIBRARY) void fetchGlobalQuotes().then(setEdits);
  }, []);

  const loadDataset = useCallback(() => {
    setDataset((s) => (s === 'ready' ? s : 'loading'));
    openDatasetProvider.all().then((q) => { setSetQuotes(q); setDataset('ready'); }, () => setDataset('failed'));
  }, []);

  const refreshEdits = useCallback(async () => setEdits(await fetchGlobalQuotes(true)), []);

  const quotes = useMemo(() => dedupe(applyGlobal([...LIBRARY, ...feedQuotes, ...setQuotes], edits)), [feedQuotes, setQuotes, edits]);
  const byId = useMemo(() => new Map(quotes.map((q) => [q.id, q])), [quotes]);
  const value = useMemo(
    () => ({ quotes, dataset, feed, loadDataset, edits, refreshEdits, find: (id: string) => byId.get(id) }),
    [quotes, dataset, feed, loadDataset, edits, refreshEdits, byId],
  );
  return <CatalogContext value={value}>{children}</CatalogContext>;
}
