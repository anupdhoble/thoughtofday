import { Link } from 'react-router';
import { dayNumber } from '../lib/daily.ts';
import { useUserData } from '../state/UserDataContext.tsx';
import { categoryPath, thoughtPath } from './QuoteCard.tsx';

/** A quiet record of the last four weeks. No streak to lose. */
export function Rhythm({ today }: { today: string }) {
  const { data } = useUserData();
  const visited = new Set(data.visits);
  const days = Array.from({ length: 28 }, (_, i) => new Date((dayNumber(today) - 27 + i) * 86_400_000).toISOString().slice(0, 10));
  const count = days.filter((d) => visited.has(d)).length;
  const history = Object.values(data.history).sort((a, b) => b.at - a.at);
  const copies = history.reduce((n, h) => n + h.copies, 0);
  const tally = new Map<string, number>();
  for (const f of Object.values(data.favorites)) tally.set(f.quote.category, (tally.get(f.quote.category) ?? 0) + 2);
  for (const h of history) if (h.copies) tally.set(h.quote.category, (tally.get(h.quote.category) ?? 0) + h.copies);
  const top = [...tally].sort((a, b) => b[1] - a[1]).slice(0, 3);
  const recent = history.filter((h) => h.copies).slice(0, 2);

  return (
    <section aria-label="Your last four weeks" className="grid gap-8 border-y border-line py-7 md:grid-cols-3">
      <div>
        <h2 className="font-semibold">Your last four weeks</h2>
        <div role="img" aria-label={`Visited on ${count} of the last 28 days`} className="mt-3 grid w-fit grid-cols-14 gap-1.5">
          {days.map((d) => <span key={d} title={d} className={`size-3 rounded-full ${visited.has(d) ? 'bg-gold' : 'bg-wash'} ${d === today ? 'ring-2 ring-gold ring-offset-2 ring-offset-paper' : ''}`} />)}
        </div>
        <p className="mt-3 text-sm text-soft">{count} {count === 1 ? 'day' : 'days'} visited, {copies} {copies === 1 ? 'thought' : 'thoughts'} copied</p>
      </div>
      <div>
        <h2 className="font-semibold">Categories you favor</h2>
        {top.length ? (
          <ul className="mt-3 flex flex-wrap gap-2">{top.map(([name]) => <li key={name}><Link to={categoryPath(name)} className="chip">{name}</Link></li>)}</ul>
        ) : <p className="mt-3 text-sm text-soft">Save or copy a few thoughts and your favorites show up here.</p>}
      </div>
      <div className="min-w-0">
        <h2 className="font-semibold">Recently copied</h2>
        {recent.length ? (
          <ul className="mt-3 space-y-1.5">{recent.map((h) => <li key={h.quote.id} className="truncate"><Link to={thoughtPath(h.quote)} className="quote text-[1.0625rem] hover:underline">{h.quote.text}</Link></li>)}</ul>
        ) : <p className="mt-3 text-sm text-soft">Nothing yet. Copy today’s thought to start.</p>}
      </div>
    </section>
  );
}
