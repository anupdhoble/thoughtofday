import type { Quote } from '../types.ts';
import { hash } from './text.ts';

export const deviceTimeZone = (): string => Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';

/** Calendar date in a time zone, as YYYY-MM-DD. */
export function localDate(now: Date, timeZone: string): string {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  } catch {
    return now.toISOString().slice(0, 10);
  }
}

export const dayNumber = (date: string): number => Math.round(Date.parse(`${date}T00:00:00Z`) / 86_400_000);

export function dayOfYear(date: string): number {
  return dayNumber(date) - dayNumber(`${date.slice(0, 4)}-01-01`) + 1;
}

/** Milliseconds until the calendar date changes in the given zone. */
export function msUntilNextDay(now: Date, timeZone: string): number {
  const today = localDate(now, timeZone);
  let lo = 0;
  let hi = 26 * 3_600_000;
  while (hi - lo > 500) {
    const mid = (lo + hi) / 2;
    if (localDate(new Date(now.getTime() + mid), timeZone) === today) lo = mid;
    else hi = mid;
  }
  return Math.ceil(hi);
}

/** The same order for everyone, regardless of how the library file is sorted. */
export const seededOrder = (quotes: Quote[], seed: string): Quote[] =>
  quotes.map((q) => [hash(seed + q.id), q] as const).sort((a, b) => a[0] - b[0] || (a[1].id < b[1].id ? -1 : 1)).map(([, q]) => q);

/**
 * Walks a shuffled list one step per day, so a line only comes back once the whole pool
 * has been shown. `recent` guards the seams: when the library or the reader's preferences
 * change, the order shifts and could otherwise repeat something from last week.
 */
export function pickDaily(pool: Quote[], date: string, recent: ReadonlySet<string> = new Set()): Quote | undefined {
  if (!pool.length) return undefined;
  const order = seededOrder(pool, 'daily');
  const start = dayNumber(date) % order.length;
  for (let i = 0; i < order.length; i++) {
    const q = order[(start + i) % order.length]!;
    if (!recent.has(q.id)) return q;
  }
  return order[start];
}

/** The daily line always has a known author, whatever the reader's filter allows. */
export function dailyCandidates(pool: Quote[]): Quote[] {
  const credited = pool.filter((q) => q.author && (q.attribution === 'verified' || q.attribution === 'uncertain'));
  return credited.length ? credited : pool;
}

/** Today's thought followed by those of the coming days, without repeats. */
export function upcoming(pool: Quote[], today: string, first: Quote, days: number, shown: Iterable<string> = []): Quote[] {
  const candidates = dailyCandidates(pool);
  const used = new Set([...shown, first.id]);
  const list = [first];
  for (let i = 1; i < days; i++) {
    const date = new Date((dayNumber(today) + i) * 86_400_000).toISOString().slice(0, 10);
    const quote = pickDaily(candidates, date, used);
    if (!quote || list.some((q) => q.id === quote.id)) break;
    used.add(quote.id);
    list.push(quote);
  }
  return list;
}
