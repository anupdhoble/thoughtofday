import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { creditLine } from '../lib/text.ts';
import type { Quote } from '../types.ts';
import { CopyButton, FavoriteButton } from './actions.tsx';
import { ExplainButton } from './Explain.tsx';
import { AttributionBadge } from './AttributionBadge.tsx';

export const wallpaperPath = (q: Quote): string => `/wallpaper/?id=${encodeURIComponent(q.id)}`;
export const thoughtPath = (q: Quote): string => `/thought/?id=${encodeURIComponent(q.id)}`;
export const categoryPath = (name: string): string => `/explore/?category=${encodeURIComponent(name)}`;

function Credit({ quote }: { quote: Quote }) {
  return (
    <p className="min-w-0 text-sm">
      <span className="font-semibold">{creditLine(quote)}</span>
      {quote.work && <cite className="quote block truncate text-[0.9375rem] text-soft">{quote.work}</cite>}
    </p>
  );
}

export function QuoteCard({ quote, note, actions }: { quote: Quote; note?: ReactNode; actions?: ReactNode }) {
  return (
    <article className="panel flex flex-col p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3 text-[0.8125rem]">
        <Link to={categoryPath(quote.category)} className="link">{quote.category}</Link>
        <AttributionBadge kind={quote.attribution} />
      </div>
      <Link to={thoughtPath(quote)} className="group mt-3 mb-5 flex-1">
        <blockquote className={`quote ${quote.text.length < 70 ? 'text-2xl leading-[1.25]' : 'text-[1.25rem] leading-[1.36]'} decoration-gold decoration-1 underline-offset-4 group-hover:underline`}>
          {quote.text}
        </blockquote>
      </Link>
      <footer className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <Credit quote={quote} />
          {note && <p className="mt-1 text-[0.8125rem] text-soft">{note}</p>}
        </div>
        <div className="-mr-2.5 -mb-2 flex shrink-0">
          {actions}
          <ExplainButton quote={quote} />
          <FavoriteButton quote={quote} />
          <CopyButton quote={quote} />
        </div>
      </footer>
    </article>
  );
}

/** Compact form for the collection columns on the home page. */
export function QuoteRow({ quote }: { quote: Quote }) {
  return (
    <li className="flex items-start gap-2 border-t border-line py-4">
      <div className="min-w-0 flex-1">
        <Link to={thoughtPath(quote)} className="quote text-[1.1875rem] leading-[1.35] decoration-gold decoration-1 underline-offset-4 hover:underline">{quote.text}</Link>
        <p className="mt-1.5 text-sm text-soft">{creditLine(quote)}</p>
      </div>
      <div className="-mt-1.5 -mr-2.5 flex shrink-0">
        <ExplainButton quote={quote} />
        <FavoriteButton quote={quote} />
        <CopyButton quote={quote} />
      </div>
    </li>
  );
}

export function QuoteGrid({ children }: { children: ReactNode }) {
  return <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{children}</div>;
}
