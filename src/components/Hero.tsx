import { ArrowRight, Check, Copy, ExternalLink, Monitor, RotateCcw } from 'lucide-react';
import { Link } from 'react-router';
import { dayOfYear } from '../lib/daily.ts';
import { creditLine } from '../lib/text.ts';
import type { Quote } from '../types.ts';
import { AttributionBadge } from './AttributionBadge.tsx';
import { FavoriteButton, useCopyQuote } from './actions.tsx';
import { ExplainButton } from './Explain.tsx';
import { CoverArt, coverStyle } from './CoverArt.tsx';
import { categoryPath, thoughtPath, wallpaperPath } from './QuoteCard.tsx';

const size = (n: number): string =>
  n < 60 ? 'text-[2.5rem] sm:text-6xl lg:text-7xl' : n < 110 ? 'text-[2.125rem] sm:text-5xl lg:text-6xl' : 'text-[1.75rem] sm:text-4xl lg:text-5xl';

interface Props { date: string; quote: Quote; isDaily: boolean; onNext(): void; onReset(): void }

export function Hero({ date, quote, isDaily, onNext, onReset }: Props) {
  const { copy, copied } = useCopyQuote();
  const done = copied === quote.id;
  const day = new Date(`${date}T12:00:00Z`);
  const long = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(day);
  return (
    <section aria-label="Thought of the day" style={coverStyle(date)} className="cover relative isolate overflow-hidden rounded-3xl border border-line">
      <CoverArt date={date} />
      <div className="relative flex min-h-[35rem] flex-col p-6 pb-7 sm:p-10 lg:min-h-[38rem] lg:p-14 lg:pb-12">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-ink/25 pb-3">
          <h1 className="text-[0.8125rem] font-semibold tracking-[0.14em]">{isDaily ? 'THOUGHT OF THE DAY' : 'ANOTHER THOUGHT'}</h1>
          <p className="text-sm">{long}<span className="hidden sm:inline">, day {dayOfYear(date)}</span></p>
        </div>

        <div key={quote.id} className="thought flex flex-1 flex-col justify-center py-9">
          <blockquote className={`quote max-w-[17em] leading-[1.1] sm:mr-44 ${size(quote.text.length)}`} style={{ letterSpacing: '-0.022em' }}>
            {quote.text}
          </blockquote>
          <div className="mt-6 flex flex-wrap items-center gap-x-4 gap-y-2">
            <p className="text-lg font-semibold">{creditLine(quote)}</p>
            {quote.work && <cite className="quote text-lg">{quote.work}</cite>}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <Link to={categoryPath(quote.category)} className="rounded-full bg-card px-3 py-1 font-medium hover:underline">{quote.category}</Link>
            <span className="rounded-full bg-card px-3 py-1"><AttributionBadge kind={quote.attribution} /></span>
            {quote.sourceUrl ? (
              <a href={quote.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 hover:underline">Source <ExternalLink size={13} aria-hidden /></a>
            ) : (
              <Link to={thoughtPath(quote)} className="rounded-full bg-card px-3 py-1 hover:underline">About this quote</Link>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button className="btn btn-solid min-h-13 w-full px-7 text-base shadow-lg sm:w-auto" onClick={() => void copy(quote, 'author')}>
            {done ? <Check size={19} aria-hidden /> : <Copy size={19} aria-hidden />}{done ? 'Copied' : 'Copy to Teams'}
          </button>
          <button className="btn btn-quiet flex-1 sm:min-h-13 sm:flex-none" onClick={() => void copy(quote, 'quote')}>Quote only</button>
          <FavoriteButton quote={quote} label className="btn btn-quiet flex-1 sm:min-h-13 sm:flex-none" />
          <ExplainButton quote={quote} label className="btn btn-quiet flex-1 sm:min-h-13 sm:flex-none" />
          <Link to={wallpaperPath(quote)} className="btn btn-quiet flex-1 sm:min-h-13 sm:flex-none"><Monitor size={17} aria-hidden /> Wallpaper</Link>
          <button className="btn btn-quiet flex-1 sm:min-h-13 sm:flex-none" onClick={onNext}>Next thought <ArrowRight size={17} aria-hidden /></button>
          {!isDaily && <button className="btn btn-quiet w-full sm:min-h-13 sm:w-auto" onClick={onReset}><RotateCcw size={16} aria-hidden /> Back to today’s</button>}
        </div>
      </div>
    </section>
  );
}
