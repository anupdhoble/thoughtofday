import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router';
import { Shuffle } from 'lucide-react';
import { Hero } from '../components/Hero.tsx';
import { QuoteCard, QuoteGrid, QuoteRow, thoughtPath } from '../components/QuoteCard.tsx';
import { CopyButton, FavoriteButton } from '../components/actions.tsx';
import { ExplainButton } from '../components/Explain.tsx';
import { Rhythm } from '../components/Rhythm.tsx';
import { dayNumber, seededOrder } from '../lib/daily.ts';
import { creditLine } from '../lib/text.ts';
import { useCatalog } from '../state/CatalogContext.tsx';
import { useDaily, usePool } from '../state/useDaily.ts';
import { useUserData } from '../state/UserDataContext.tsx';

const COLLECTIONS = [
  { title: 'Leadership & Ownership', categories: ['Leadership', 'Ownership', 'Accountability', 'Decision Making'] },
  { title: 'Discipline & Growth', categories: ['Discipline', 'Continuous Learning', 'Consistency', 'Resilience', 'Focus'] },
  { title: 'Wisdom & Philosophy', categories: ['Wisdom', 'Life Philosophy', 'Perspective', 'Time', 'Humility'] },
  { title: 'Teamwork & Excellence', categories: ['Teamwork', 'Collaboration', 'Excellence', 'Quality', 'Professionalism'] },
];

const Heading = ({ title, children }: { title: string; children?: React.ReactNode }) => (
  <div className="mb-5 flex items-end justify-between gap-4">
    <h2 className="quote text-3xl sm:text-[2.125rem]">{title}</h2>
    {children}
  </div>
);

export function Home() {
  const { today, daily, shown, isDaily, next, reset } = useDaily();
  const { recordSeen, sync } = useUserData();
  const { quotes } = useCatalog();
  const pool = usePool();
  const [shuffle, setShuffle] = useState(0);

  useEffect(() => {
    if (sync !== 'connecting') recordSeen(shown);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- record once per thought shown
  }, [shown.id, sync]);

  const discover = useMemo(
    () => seededOrder(pool.filter((q) => q.id !== daily.id), `${today}/${shuffle}`).slice(0, 6),
    [pool, today, shuffle, daily.id],
  );
  const known = useMemo(() => {
    const week = Math.floor((dayNumber(today) + 3) / 7); // weeks start on Monday
    return seededOrder(quotes.filter((q) => q.weight === 3 && q.id !== daily.id), `week${week}`).slice(0, 5);
  }, [quotes, today, daily.id]);
  const collections = useMemo(() => {
    const used = new Set([daily.id, ...discover.map((q) => q.id), ...known.map((q) => q.id)]);
    return COLLECTIONS.map((c) => {
      const items = seededOrder(quotes.filter((q) => q.attribution === 'verified' && c.categories.includes(q.category) && !used.has(q.id)), today).slice(0, 3);
      return { ...c, items };
    });
  }, [quotes, today, daily.id, discover, known]);

  return (
    <div className="space-y-16">
      <Hero date={today} quote={shown} isDaily={isDaily} onNext={next} onReset={reset} />

      <section>
        <Heading title="Discover More">
          <button className="btn btn-quiet" onClick={() => setShuffle((n) => n + 1)}><Shuffle size={16} aria-hidden /> Shuffle</button>
        </Heading>
        <QuoteGrid>{discover.map((q) => <QuoteCard key={q.id} quote={q} />)}</QuoteGrid>
      </section>

      <section>
        <Heading title="Trending Thoughts"><p className="hidden text-sm text-soft sm:block">Widely quoted lines, a new set every Monday</p></Heading>
        <ol className="border-b border-line">
          {known.map((q) => (
            <li key={q.id} className="flex items-center gap-4 border-t border-line py-5">
              <div className="min-w-0 flex-1 items-baseline justify-between gap-8 md:flex">
                <Link to={thoughtPath(q)} className="quote text-2xl leading-snug decoration-gold decoration-1 underline-offset-4 hover:underline sm:text-[1.75rem]">{q.text}</Link>
                <p className="mt-1.5 shrink-0 text-sm text-soft md:mt-0 md:text-right">{creditLine(q)}</p>
              </div>
              <div className="-mr-2.5 flex shrink-0"><ExplainButton quote={q} /><FavoriteButton quote={q} /><CopyButton quote={q} /></div>
            </li>
          ))}
        </ol>
      </section>

      <Rhythm today={today} />

      <div className="grid gap-x-12 gap-y-12 md:grid-cols-2">
        {collections.map((c) => (
          <section key={c.title}>
            <Heading title={c.title}>
              <Link className="link shrink-0 pb-1 text-sm" to={`/explore/?category=${c.categories.map(encodeURIComponent).join(',')}`}>See all</Link>
            </Heading>
            <ul>{c.items.map((q) => <QuoteRow key={q.id} quote={q} />)}</ul>
          </section>
        ))}
      </div>
    </div>
  );
}
