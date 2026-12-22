import { beforeEach, describe, expect, it } from 'vitest';
import { CATEGORIES } from '../src/config/categories.ts';
import { classify, isWorkSafe, matches } from '../src/lib/classify.ts';
import { localDate, msUntilNextDay, pickDaily } from '../src/lib/daily.ts';
import { applyGlobal, decodeDocument } from '../src/lib/globalQuotes.ts';
import { TEAMS_LIMIT, normalize, statusText } from '../src/lib/text.ts';
import { parseRow } from '../src/pages/Manage.tsx';
import { LIBRARY } from '../src/providers/library.ts';
import { fromDataset } from '../src/providers/openDataset.ts';
import { dedupe } from '../src/providers/registry.ts';
import { LocalBackend, readGuest, trimHistory } from '../src/state/backend.ts';
import type { Quote } from '../src/types.ts';

const quote = (over: Partial<Quote> = {}): Quote => ({
  id: 'x', text: 'Simplify, simplify.', author: 'Henry David Thoreau', category: 'Focus', tags: [],
  attribution: 'verified', provider: 'library', weight: 1, ...over,
});

describe('library', () => {
  it('covers every category with complete, unique, sourced quotes', () => {
    const used = new Set(LIBRARY.map((q) => q.category));
    expect(CATEGORIES.filter((c) => !used.has(c))).toEqual([]);
    expect([...used].filter((c) => !CATEGORIES.includes(c))).toEqual([]);
    expect(new Set(LIBRARY.map((q) => q.id)).size).toBe(LIBRARY.length);
    expect(new Set(LIBRARY.map((q) => normalize(q.text))).size).toBe(LIBRARY.length);
    for (const q of LIBRARY) {
      expect(q.author).toBeTruthy();
      expect(q.sourceUrl).toMatch(/^https:\/\/standardebooks\.org\//);
      expect(statusText(q, 'author').length).toBeLessThanOrEqual(TEAMS_LIMIT);
    }
  });
});

describe('status text', () => {
  it('uses the "quote" — author format', () => {
    expect(statusText(quote(), 'author')).toBe('"Simplify, simplify." — Henry David Thoreau');
    expect(statusText(quote(), 'quote')).toBe('"Simplify, simplify."');
  });
  it('never lets a non-quotation pass as one', () => {
    expect(statusText(quote({ attribution: 'ai', author: null }), 'author')).toContain('— AI-generated thought');
    expect(statusText(quote({ attribution: 'paraphrase', author: 'Seneca' }), 'author')).toBe('Simplify, simplify. — Paraphrased from Seneca');
    expect(statusText(quote({ attribution: 'uncertain', author: null }), 'author')).toContain('— Author unknown');
  });
});

describe('daily selection', () => {
  it('follows the calendar of the chosen time zone', () => {
    const now = new Date('2026-03-01T20:00:00Z');
    expect(localDate(now, 'Asia/Kolkata')).toBe('2026-03-02');
    expect(localDate(now, 'America/New_York')).toBe('2026-03-01');
    expect(msUntilNextDay(now, 'Asia/Kolkata') / 3_600_000).toBeCloseTo(22.5, 2);
  });
  it('is stable within a day and does not repeat until the pool is used up', () => {
    const days = Array.from({ length: LIBRARY.length }, (_, i) => new Date(Date.UTC(2026, 0, 1 + i)).toISOString().slice(0, 10));
    const picks = days.map((d) => pickDaily(LIBRARY, d)!.id);
    expect(new Set(picks).size).toBe(LIBRARY.length);
    expect(pickDaily([...LIBRARY].reverse(), days[5]!)!.id).toBe(picks[5]);
  });
  it('skips recent quotes, but still answers when everything is recent', () => {
    const first = pickDaily(LIBRARY, '2026-01-01')!;
    expect(pickDaily(LIBRARY, '2026-01-01', new Set([first.id]))!.id).not.toBe(first.id);
    expect(pickDaily([first], '2026-01-01', new Set([first.id]))!.id).toBe(first.id);
    expect(pickDaily([], '2026-01-01')).toBeUndefined();
  });
});

describe('classifying and searching', () => {
  it('assigns known categories only', () => {
    expect(classify('A leader takes responsibility.')[0]).toBe('Leadership');
    expect(classify('xyz')).toEqual([]);
    expect(classify('Courage, patience and hard work bring success').every((c) => CATEGORIES.includes(c))).toBe(true);
  });
  it('filters lines that do not belong in a work status', () => {
    expect(isWorkSafe('Politics is the art of the possible.')).toBe(false);
    expect(isWorkSafe('Begin with the end in mind.')).toBe(true);
  });
  it('matches every word across text, author, category and tags', () => {
    expect(matches(quote({ tags: ['simplicity'] }), 'thoreau simplicity focus')).toBe(true);
    expect(matches(quote(), 'thoreau courage')).toBe(false);
  });
});

describe('sources', () => {
  it('marks open dataset quotes as unconfirmed and drops unsuitable ones', () => {
    const rows = [
      { _id: '1', content: 'Patience is the companion of wisdom.', author: 'Augustine', tags: [] },
      { _id: '2', content: 'War is a continuation of politics by other means.', author: 'X', tags: [] },
      { _id: '3', content: 'Patience '.repeat(40), author: 'X', tags: [] },
    ];
    const out = fromDataset(rows);
    expect(out).toHaveLength(1);
    expect(out[0]).toMatchObject({ attribution: 'uncertain', category: 'Patience' });
  });
  it('keeps the better-sourced copy of a duplicate', () => {
    const out = dedupe([quote(), quote({ id: 'y', text: 'simplify — simplify', attribution: 'uncertain' })]);
    expect(out.map((q) => q.id)).toEqual(['x']);
  });
  it('lets owner edits replace or hide a built-in quote', () => {
    expect(applyGlobal([quote()], [quote({ text: 'Edited.' })])[0]!.text).toBe('Edited.');
    expect(applyGlobal([quote()], [{ ...quote(), hidden: true }])).toEqual([]);
  });
  it('decodes Firestore REST documents', () => {
    const d = decodeDocument('projects/p/databases/(default)/documents/dailyThought/app/quotes/abc', {
      text: { stringValue: 'Hi' }, author: { nullValue: null }, weight: { integerValue: '2' }, tags: { arrayValue: { values: [{ stringValue: 'a' }] } }, hidden: { booleanValue: true },
    });
    expect(d).toMatchObject({ id: 'abc', text: 'Hi', author: null, weight: 2, tags: ['a'], hidden: true });
  });
  it('rejects unsafe or mislabelled imports', () => {
    const base = { text: 'A line.', category: 'Focus' };
    expect(parseRow(base)).toMatchObject({ attribution: 'uncertain', author: null });
    expect(parseRow({ ...base, attribution: 'verified', author: 'A' })).toContain('source link');
    expect(parseRow({ ...base, attribution: 'ai', author: 'Einstein' })).toContain('cannot have an author');
    expect(parseRow({ ...base, category: 'Nope' })).toContain('unknown category');
    expect(parseRow({ ...base, sourceUrl: 'javascript:alert(1)' })).not.toHaveProperty('sourceUrl');
  });
});

describe('guest storage', () => {
  beforeEach(() => localStorage.clear());
  it('saves, reads back and removes', async () => {
    const b = new LocalBackend();
    await b.put('favorites', 'x', { quote: quote(), at: 1 });
    await b.set('visits', ['2026-01-01']);
    expect(readGuest().favorites.x!.quote.text).toBe('Simplify, simplify.');
    await b.remove('favorites', 'x');
    expect(readGuest()).toMatchObject({ favorites: {}, visits: ['2026-01-01'] });
  });
  it('survives corrupt data and caps history', () => {
    localStorage.setItem('dt.guest', '{oops');
    expect(readGuest().favorites).toEqual({});
    const many = Object.fromEntries(Array.from({ length: 250 }, (_, i) => [`h${i}`, { quote: quote(), at: i, copies: 0, copiedAt: null }]));
    const kept = trimHistory(many);
    expect(Object.keys(kept)).toHaveLength(200);
    expect(kept.h249).toBeDefined();
    expect(kept.h0).toBeUndefined();
  });
});
