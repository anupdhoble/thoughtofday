import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Copy, ExternalLink, Monitor } from 'lucide-react';
import { ATTRIBUTION, AttributionBadge } from '../components/AttributionBadge.tsx';
import { FavoriteButton, useCopyQuote } from '../components/actions.tsx';
import { ExplainButton } from '../components/Explain.tsx';
import { Empty, Loading } from '../components/Page.tsx';
import { QuoteCard, QuoteGrid, categoryPath, wallpaperPath } from '../components/QuoteCard.tsx';
import { creditLine } from '../lib/text.ts';
import { authorDetails } from '../providers/registry.ts';
import type { AuthorDetails } from '../providers/types.ts';
import { useCatalog } from '../state/CatalogContext.tsx';
import { useUserData } from '../state/UserDataContext.tsx';
import type { Quote } from '../types.ts';

export function related(quote: Quote, quotes: Quote[], n = 3): Quote[] {
  const score = (q: Quote) =>
    (q.category === quote.category ? 3 : 0) + (q.author && q.author === quote.author ? 1 : 0) +
    q.tags.filter((t) => quote.tags.includes(t)).length * 2 + (q.attribution === 'verified' ? 1 : 0);
  return quotes.filter((q) => q.id !== quote.id).map((q) => [score(q), q] as const).sort((a, b) => b[0] - a[0]).slice(0, n).map(([, q]) => q);
}

export function Thought() {
  const [params] = useSearchParams();
  const id = params.get('id') ?? '';
  const { find, quotes, dataset, loadDataset } = useCatalog();
  const { data } = useUserData();
  const { copy } = useCopyQuote();
  const quote = find(id) ?? data.favorites[id]?.quote ?? data.history[id]?.quote ?? data.personalQuotes[id]?.quote;
  const [author, setAuthor] = useState<AuthorDetails>();

  // A shared link may point into the open dataset, which is only fetched when needed.
  useEffect(() => { if (!quote) loadDataset(); }, [quote, loadDataset]);
  useEffect(() => {
    let live = true;
    setAuthor(undefined);
    if (quote && quote.attribution !== 'personal') void authorDetails(quote).then((a) => { if (live) setAuthor(a); });
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the id identifies the quote
  }, [quote?.id]);
  useEffect(() => { window.scrollTo(0, 0); }, [id]);
  const more = useMemo(() => (quote ? related(quote, quotes) : []), [quote, quotes]);

  if (!quote)
    return dataset === 'loading' || dataset === 'idle' ? <Loading label="Finding that thought…" />
      : <Empty title="That thought is not in the collection" action={<Link to="/explore/" className="btn btn-solid">Explore</Link>}>It may have been removed, or the link is incomplete.</Empty>;

  return (
    <>
      <article className="mx-auto max-w-3xl py-10 sm:py-16">
        <Link to={categoryPath(quote.category)} className="link">{quote.category}</Link>
        <blockquote className="quote mt-4 text-[2rem] leading-[1.18] sm:text-5xl" style={{ letterSpacing: '-0.02em' }}>{quote.text}</blockquote>
        <p className="mt-6 text-lg font-semibold">{creditLine(quote)}</p>
        {quote.work && <cite className="quote text-lg text-soft">{quote.work}</cite>}
        <div className="mt-8 flex flex-wrap gap-2.5">
          <button className="btn btn-solid" onClick={() => void copy(quote, 'author')}><Copy size={17} aria-hidden /> Copy to Teams</button>
          <button className="btn btn-quiet" onClick={() => void copy(quote, 'quote')}>Quote only</button>
          <ExplainButton quote={quote} label className="btn btn-quiet" />
          <FavoriteButton quote={quote} label className="btn btn-quiet" />
          <Link to={wallpaperPath(quote)} className="btn btn-quiet"><Monitor size={17} aria-hidden /> Wallpaper</Link>
        </div>
        <dl className="mt-10 grid gap-x-8 gap-y-4 border-t border-line pt-6 text-[0.9375rem] sm:grid-cols-[8rem_1fr]">
          <dt className="text-soft">Attribution</dt>
          <dd><AttributionBadge kind={quote.attribution} /><p className="mt-1">{ATTRIBUTION[quote.attribution].explain}</p></dd>
          {quote.sourceUrl && <><dt className="text-soft">Source</dt><dd><a className="link inline-flex items-center gap-1.5" href={quote.sourceUrl} target="_blank" rel="noreferrer">{quote.attribution === 'verified' ? 'Read it in context' : 'Where it was found'} <ExternalLink size={14} aria-hidden /></a></dd></>}
          {author && <><dt className="text-soft">Author</dt><dd>{author.description && <p>{author.description}</p>}<a className="link inline-flex items-center gap-1.5" href={author.url} target="_blank" rel="noreferrer">{author.name} on Wikipedia <ExternalLink size={14} aria-hidden /></a></dd></>}
        </dl>
      </article>
      <h2 className="quote mb-5 text-3xl">Related thoughts</h2>
      <QuoteGrid>{more.map((q) => <QuoteCard key={q.id} quote={q} />)}</QuoteGrid>
    </>
  );
}
