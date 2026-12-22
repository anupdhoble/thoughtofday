import { useCallback, useEffect, useMemo, useState } from 'react';
import { fitsStatus } from '../lib/classify.ts';
import { localDate, msUntilNextDay, pickDaily } from '../lib/daily.ts';
import { load, save } from '../lib/storage.ts';
import type { Quote } from '../types.ts';
import { useCatalog } from './CatalogContext.tsx';
import { useUserData } from './UserDataContext.tsx';

interface DailyRecord { date: string; key: string; quote: Quote }
const LOG = 'daily';

/** Today's date in the reader's zone; rolls over at midnight even if the tab stays open. */
export function useToday(): string {
  const { timeZone } = useUserData();
  const [now, setNow] = useState(() => new Date());
  const today = localDate(now, timeZone);
  useEffect(() => {
    const refresh = () => setNow(new Date());
    const timer = setTimeout(refresh, msUntilNextDay(new Date(), timeZone) + 1000);
    document.addEventListener('visibilitychange', refresh);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', refresh); };
  }, [today, timeZone]);
  return today;
}

export function usePool(): Quote[] {
  const { quotes } = useCatalog();
  const { data: { preferences } } = useUserData();
  return useMemo(() => {
    const usable = quotes.filter((q) => fitsStatus(q.text) && (preferences.verifiedOnly ? q.attribution === 'verified' : true));
    const preferred = preferences.categories.length ? usable.filter((q) => preferences.categories.includes(q.category)) : usable;
    return preferred.length ? preferred : usable;
  }, [quotes, preferences.verifiedOnly, preferences.categories]);
}

/** The day's thought, cached so it stays put for the day, plus "next" for browsing on. */
export function useDaily() {
  const today = useToday();
  const pool = usePool();
  const { data, sync } = useUserData();
  const [browsed, setBrowsed] = useState<Quote | null>(null);
  const key = JSON.stringify([data.preferences.categories, data.preferences.verifiedOnly]);

  const daily = useMemo(() => {
    const log = load<DailyRecord[]>(LOG, []);
    const cached = log.find((r) => r.date === today && r.key === key);
    if (cached) return cached.quote;
    // The daily line always has a known author, whatever the reader's filter allows.
    const candidates = pool.filter((q) => q.author && (q.attribution === 'verified' || q.attribution === 'uncertain'));
    const recent = new Set(log.filter((r) => r.date !== today).map((r) => r.quote.id));
    const quote = pickDaily(candidates.length ? candidates : pool, today, recent)!;
    if (sync !== 'connecting') save(LOG, [{ date: today, key, quote }, ...log.filter((r) => r.date !== today)].slice(0, 90));
    return quote;
  }, [today, key, pool, sync]);

  useEffect(() => setBrowsed(null), [today]);

  const next = useCallback(() => {
    const current = browsed ?? daily;
    const others = pool.filter((q) => q.id !== current.id && q.id !== daily.id);
    const unseen = others.filter((q) => !(q.id in data.history));
    const from = unseen.length ? unseen : others;
    const pick = from[Math.floor(Math.random() * from.length)];
    if (pick) setBrowsed(pick);
  }, [browsed, daily, pool, data.history]);

  return { today, daily, shown: browsed ?? daily, isDaily: !browsed, next, reset: () => setBrowsed(null) };
}
