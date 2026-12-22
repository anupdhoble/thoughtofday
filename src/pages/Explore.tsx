import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { Search, X } from 'lucide-react';
import { Empty, PageHeader } from '../components/Page.tsx';
import { QuoteCard, QuoteGrid } from '../components/QuoteCard.tsx';
import { CATEGORY_GROUPS } from '../config/categories.ts';
import { matches } from '../lib/classify.ts';
import { seededOrder } from '../lib/daily.ts';
import { useCatalog } from '../state/CatalogContext.tsx';
import { useUserData } from '../state/UserDataContext.tsx';
import type { Quote } from '../types.ts';

const KINDS = [
  { id: '', label: 'All' },
  { id: 'verified', label: 'Verified' },
  { id: 'uncertain', label: 'Unconfirmed' },
  { id: 'ai', label: 'AI-generated' },
  { id: 'paraphrase', label: 'Paraphrased' },
];
const PAGE = 24;

export function Explore() {
  const { quotes, dataset, loadDataset } = useCatalog();
  const { data } = useUserData();
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const input = useRef<HTMLInputElement>(null);
  const [count, setCount] = useState(PAGE);
  const [seed, setSeed] = useState(() => String(Math.random()));

  const query = params.get('q') ?? '';
  const category = params.get('category') ?? '';
  const author = params.get('author') ?? '';
  const kind = params.get('kind') ?? '';
  const sort = params.get('sort') ?? 'popular';

  useEffect(loadDataset, [loadDataset]);
  useEffect(() => { if ((location.state as { focus?: boolean } | null)?.focus) input.current?.focus(); }, [location]);
  useEffect(() => setCount(PAGE), [query, category, author, kind, sort]);

  const set = (key: string, value: string) =>
    setParams((p) => { if (value) p.set(key, value); else p.delete(key); return p; }, { replace: true, preventScrollReset: true });

  const everything = useMemo(() => [...Object.values(data.personalQuotes).map((p) => p.quote), ...quotes], [quotes, data.personalQuotes]);

  const authors = useMemo(() => {
    const tally = new Map<string, number>();
    for (const q of quotes) if (q.author) tally.set(q.author, (tally.get(q.author) ?? 0) + 1);
    return [...tally].sort((a, b) => a[0].localeCompare(b[0]));
  }, [quotes]);

  const results = useMemo(() => {
    const wanted = category ? category.split(',') : [];
    const hits = everything.filter((q) =>
      (!kind || q.attribution === kind) && (!author || q.author === author) &&
      (!wanted.length || wanted.some((c) => q.category === c || q.tags.includes(c))) && matches(q, query));
    const shuffled = seededOrder(hits, seed);
    if (sort === 'random') return shuffled;
    const rank: (q: Quote) => number = sort === 'newest' ? (q) => (q.addedAt ? Date.parse(q.addedAt) : 0) : (q) => q.weight;
    return shuffled.sort((a, b) => rank(b) - rank(a));
  }, [everything, query, category, author, kind, sort, seed]);

  const filtered = !!(query || category || author || kind);
  return (
    <>
      <PageHeader title="Explore">Search by phrase, author, category or tag.</PageHeader>
      <div className="space-y-4">
        <label className="relative block">
          <span className="sr-only">Search quotes</span>
          <Search size={20} className="absolute top-1/2 left-4 -translate-y-1/2 text-soft" aria-hidden />
          <input ref={input} type="search" value={query} onChange={(e) => set('q', e.target.value)} placeholder="Try “patience” or “Emerson”" className="field min-h-14 rounded-2xl pl-12 text-lg" />
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm text-soft">Category
            <select className="field mt-1" value={category} onChange={(e) => set('category', e.target.value)}>
              <option value="">All categories</option>
              {category.includes(',') && <option value={category}>{category.split(',').join(', ')}</option>}
              {CATEGORY_GROUPS.map((g) => <optgroup key={g.name} label={g.name}>{g.categories.map((c) => <option key={c}>{c}</option>)}</optgroup>)}
            </select>
          </label>
          <label className="text-sm text-soft">Author
            <select className="field mt-1" value={author} onChange={(e) => set('author', e.target.value)}>
              <option value="">All authors</option>
              {author && !authors.some(([a]) => a === author) && <option>{author}</option>}
              {authors.map(([name, n]) => <option key={name} value={name}>{name} ({n})</option>)}
            </select>
          </label>
          <label className="text-sm text-soft">Sort by
            <select className="field mt-1" value={sort} onChange={(e) => { set('sort', e.target.value); setSeed(String(Math.random())); }}>
              <option value="popular">Popularity</option><option value="newest">Newest</option><option value="random">Random</option>
            </select>
          </label>
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4" role="group" aria-label="Attribution">
          {KINDS.map((k) => <button key={k.id} className="chip" aria-pressed={kind === k.id} onClick={() => set('kind', k.id)}>{k.label}</button>)}
        </div>
      </div>

      <div className="mt-8 mb-4 flex min-h-10 items-center justify-between gap-4 text-sm text-soft">
        <p role="status">
          {results.length.toLocaleString('en')} {results.length === 1 ? 'thought' : 'thoughts'}
          {dataset === 'loading' && ', loading more…'}
        </p>
        {filtered && <button className="link inline-flex items-center gap-1" onClick={() => setParams({}, { replace: true })}><X size={15} aria-hidden /> Clear filters</button>}
      </div>
      {dataset === 'failed' && (
        <p className="mb-5 rounded-xl bg-wash px-4 py-3 text-sm">The larger open collection could not be reached, so this is the built-in library only. <button className="link" onClick={loadDataset}>Try again</button></p>
      )}

      {results.length ? (
        <>
          <QuoteGrid>{results.slice(0, count).map((q) => <QuoteCard key={q.id} quote={q} />)}</QuoteGrid>
          {count < results.length && <div className="mt-8 text-center"><button className="btn btn-quiet" onClick={() => setCount((c) => c + PAGE)}>Show more</button></div>}
        </>
      ) : dataset === 'loading' ? null : kind === 'ai' || kind === 'paraphrase' ? (
        <Empty title="None in the collection yet" action={<button className="btn btn-quiet" onClick={() => set('kind', '')}>Show all thoughts</button>}>
          AI-written and paraphrased thoughts only appear once the optional AI step of the daily job is switched on. They are always labelled.
        </Empty>
      ) : (
        <Empty title="Nothing matches that" action={<button className="btn btn-quiet" onClick={() => setParams({}, { replace: true })}>Clear filters</button>}>
          Try a single word, an author’s surname, or fewer filters.
        </Empty>
      )}
    </>
  );
}
