import { expect, it } from 'vitest';
import { upcoming } from '../src/lib/daily.ts';
import { wrap } from '../src/lib/wallpaper.ts';
import type { Quote } from '../src/types.ts';

const q = (i: number, over: Partial<Quote> = {}): Quote => ({ id: `q${i}`, text: `Thought ${i}`, author: 'A', category: 'Focus', tags: [], attribution: 'verified', provider: 'l', weight: 1, ...over });

it('fills a pack with different credited thoughts, starting with today’s', () => {
  const pool = [...Array.from({ length: 40 }, (_, i) => q(i)), q(99, { attribution: 'ai', author: null })];
  const pack = upcoming(pool, '2026-12-23', pool[7]!, 30);
  expect(pack[0]!.id).toBe('q7');
  expect(new Set(pack.map((x) => x.id)).size).toBe(30);
  expect(pack.some((x) => x.attribution === 'ai')).toBe(false);
});
it('stops instead of repeating when there are too few thoughts', () => {
  const pool = [q(1), q(2), q(3)];
  expect(upcoming(pool, '2026-12-23', pool[0]!, 30)).toHaveLength(3);
});
it('wraps without losing words', () => {
  const lines = wrap('one two three four', 9, (s) => s.length);
  expect(lines).toEqual(['one two', 'three', 'four']);
});
