// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { extractText, findWholeSentences } from '../src/lib/sourceText.ts';
// @ts-expect-error -- plain JavaScript job script
import { askGemini, fromZenQuotes, mergeFeed, vetAi } from '../scripts/refresh-feed.mjs';

const BOOK = { author: 'Test Author', work: 'Test Book', sourceUrl: 'https://example.org/book' };
const CHAPTER = extractText(
  '<html><head><title>T</title></head><body epub:type="x"><p>It is false that haste is a virtue. Patience builds the <em>strongest</em> bridges.<a href="n" epub:type="noteref">1</a> “Good work speaks quietly,” she said.</p></body></html>',
);
const json = (body: unknown, ok = true) => async () => ({ ok, status: ok ? 200 : 429, json: async () => body });

describe('AI guard', () => {
  it('credits an author only for whole sentences found in the book', () => {
    const out = vetAi({
      excerpts: [
        { text: 'patience builds the strongest bridges', category: 'Patience' },
        { text: 'haste is a virtue', category: 'Time' }, // clipped, reverses the meaning
        { text: 'Dreams are the seeds of greatness.', category: 'Success' }, // invented
      ],
      paraphrase: { text: 'Rushing is nothing to be proud of at work.', basedOn: 'Something the author never wrote.', category: 'Time' },
      original: { text: 'A calm reply is often the fastest one.', category: 'Bogus' },
    }, CHAPTER, BOOK);
    expect(out.map((q: { attribution: string }) => q.attribution)).toEqual(['verified', 'ai']);
    expect(out[0]).toMatchObject({ text: 'Patience builds the strongest bridges.', author: 'Test Author', sourceUrl: BOOK.sourceUrl });
    expect(out[1]).toMatchObject({ author: null, category: 'Life Philosophy' });
  });
  it('labels a paraphrase whose basis is real', () => {
    const [p] = vetAi({ paraphrase: { text: 'Rushing is nothing to be proud of at work.', basedOn: 'It is false that haste is a virtue.', category: 'Time' } }, CHAPTER, BOOK);
    expect(p).toMatchObject({ attribution: 'paraphrase', author: 'Test Author' });
  });
  it('joins up to three sentences', () => {
    expect(findWholeSentences(CHAPTER, 'It is false that haste is a virtue. Patience builds the strongest bridges.')).toBeTruthy();
  });
  it('parses the model response and reports failures', async () => {
    const reply = { candidates: [{ content: { parts: [{ text: '{"excerpts":[]}' }] } }] };
    await expect(askGemini('t', BOOK, 'k', json(reply))).resolves.toEqual({ excerpts: [] });
    await expect(askGemini('t', BOOK, 'k', json({}, false))).rejects.toThrow('429');
  });
});

describe('ZenQuotes', () => {
  it('ignores rate-limit notices and marks quotes unconfirmed', async () => {
    const out = await fromZenQuotes(json([
      { q: 'Too many requests. Obtain an auth key for unlimited access.', a: 'zenquotes.io' },
      { q: 'Patience is the best remedy for every trouble.', a: 'Plautus' },
      { q: 'Patience is a quiet kind of strength.', a: 'Unknown' },
    ]));
    expect(out).toHaveLength(2);
    expect(out[0]).toMatchObject({ author: 'Plautus', attribution: 'uncertain', sourceUrl: 'https://zenquotes.io/' });
    expect(out[1].author).toBeNull();
  });
  it('merges without duplicates, newest first', () => {
    const out = mergeFeed([{ text: 'Old one.' }], [{ text: 'old one' }, { text: 'New one.' }, { text: 'In library.' }], [{ text: 'In library' }], 'now');
    expect(out).toEqual([{ text: 'New one.', addedAt: 'now' }, { text: 'Old one.' }]);
  });
});
