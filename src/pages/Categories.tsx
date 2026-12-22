import { useMemo } from 'react';
import { Link } from 'react-router';
import { PageHeader } from '../components/Page.tsx';
import { categoryPath } from '../components/QuoteCard.tsx';
import { CATEGORY_GROUPS } from '../config/categories.ts';
import { useCatalog } from '../state/CatalogContext.tsx';

export function Categories() {
  const { quotes } = useCatalog();
  const { counts, authors } = useMemo(() => {
    const c = new Map<string, number>();
    const a = new Map<string, number>();
    for (const q of quotes) {
      c.set(q.category, (c.get(q.category) ?? 0) + 1);
      if (q.author && q.attribution === 'verified') a.set(q.author, (a.get(q.author) ?? 0) + 1);
    }
    return { counts: c, authors: [...a].sort((x, y) => y[1] - x[1] || x[0].localeCompare(y[0])) };
  }, [quotes]);
  return (
    <>
      <PageHeader title="Categories">Pick the mood of the day.</PageHeader>
      <div className="space-y-12">
        {CATEGORY_GROUPS.map((g) => (
          <section key={g.name} className="grid gap-x-10 gap-y-4 border-t border-line pt-6 md:grid-cols-[17rem_1fr]">
            <div>
              <h2 className="quote text-2xl">{g.name}</h2>
              <p className="mt-1 text-[0.9375rem] text-soft">{g.blurb}</p>
            </div>
            <ul className="grid grid-cols-2 gap-x-6 lg:grid-cols-3">
              {g.categories.map((c) => (
                <li key={c}>
                  <Link to={categoryPath(c)} className="flex min-h-11 items-center justify-between gap-2 border-b border-line py-2 hover:text-gold">
                    <span>{c}</span><span className="text-sm text-soft tabular-nums">{counts.get(c) ?? 0}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
        <section className="border-t border-line pt-6">
          <h2 className="quote mb-4 text-2xl">Authors in the verified library</h2>
          <ul className="flex flex-wrap gap-2">
            {authors.map(([name, n]) => <li key={name}><Link className="chip" to={`/explore/?author=${encodeURIComponent(name)}`}>{name}<span className="text-soft">{n}</span></Link></li>)}
          </ul>
        </section>
      </div>
    </>
  );
}
