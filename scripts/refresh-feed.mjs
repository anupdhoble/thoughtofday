// Scheduled job: collects fresh quotes and writes public/feed.json.
// Runs in GitHub Actions, so secrets stay on the server side. Every step is optional: if a
// source is down or has no key, the others still run and the previous feed is kept.
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { CATEGORIES } from '../src/config/categories.ts';
import { classify, fitsStatus, isWorkSafe } from '../src/lib/classify.ts';
import { extractText, findWholeSentences } from '../src/lib/sourceText.ts';
import { normalize, quoteId } from '../src/lib/text.ts';

const FEED = new URL('../public/feed.json', import.meta.url);
const LIBRARY = new URL('../src/data/library.json', import.meta.url);
const MAX_ITEMS = 400;
const ZEN_PER_DAY = 6;

const usable = (text) => fitsStatus(text) && isWorkSafe(text);

/** One retry after a pause: a single dropped connection should not cost a day's quotes. */
async function twice(action, pause = 8000) {
  try {
    return await action();
  } catch {
    await new Promise((done) => setTimeout(done, pause));
    return action();
  }
}

/** ZenQuotes: free without a key, attribution link required, ~50 quotes per call. */
export async function fromZenQuotes(fetcher = fetch) {
  const res = await fetcher('https://zenquotes.io/api/quotes', { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const rows = await res.json();
  return rows.flatMap(({ q, a }) => {
    const text = q?.trim() ?? '';
    // Rate-limit notices arrive as a "quote" credited to the site itself.
    if (!usable(text) || a === 'zenquotes.io') return [];
    const [category, ...tags] = classify(text);
    if (!category) return [];
    const author = a?.trim() && !/^(unknown|anonymous)$/i.test(a.trim()) ? a.trim() : null;
    return [{ id: quoteId('z', text), text, author, category, tags, attribution: 'uncertain', provider: 'zenquotes', sourceUrl: 'https://zenquotes.io/', weight: 1 }];
  });
}

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    excerpts: { type: 'ARRAY', items: { type: 'OBJECT', properties: { text: { type: 'STRING' }, category: { type: 'STRING', enum: CATEGORIES } }, required: ['text', 'category'] } },
    paraphrase: { type: 'OBJECT', properties: { text: { type: 'STRING' }, basedOn: { type: 'STRING' }, category: { type: 'STRING', enum: CATEGORIES } }, required: ['text', 'basedOn', 'category'] },
    original: { type: 'OBJECT', properties: { text: { type: 'STRING' }, category: { type: 'STRING', enum: CATEGORIES } }, required: ['text', 'category'] },
  },
  required: ['excerpts', 'paraphrase', 'original'],
};

export async function askGemini(chapter, book, key, fetcher = fetch) {
  const model = process.env.GEMINI_MODEL || 'gemini-flash-lite-latest';
  const prompt = `Below is part of "${book.work}" by ${book.author}, a public-domain book.
Return three things for a page of short, thoughtful lines suited to a workplace status message:
1. excerpts: up to 5 complete sentences copied exactly from the text, 30 to 160 characters, that make sense on their own.
2. paraphrase: one idea from the text in your own plain modern words, under 140 characters, with basedOn set to the exact sentence it comes from.
3. original: one new thought of your own, under 140 characters. Do not quote or name anyone.
Avoid religion, politics, violence and anything about gender or race.

TEXT:
${chapter}`;
  const res = await fetcher(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA } }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const body = await res.json();
  return JSON.parse(body.candidates[0].content.parts.map((p) => p.text ?? '').join(''));
}

/**
 * The model only suggests. A line is credited to an author only if the same whole sentence
 * is found in the book, and the book's own wording is what gets published.
 */
export function vetAi(answer, chapter, book) {
  const category = (c) => (CATEGORIES.includes(c) ? c : 'Life Philosophy');
  const credit = { author: book.author, work: book.work, sourceUrl: book.sourceUrl, tags: [], weight: 1, provider: 'gemini' };
  const out = [];
  for (const e of (answer.excerpts ?? []).slice(0, 5)) {
    const text = findWholeSentences(chapter, e.text ?? '');
    if (text && usable(text)) out.push({ ...credit, id: quoteId('v', text), text, category: category(e.category), attribution: 'verified' });
  }
  const p = answer.paraphrase;
  if (p?.text && usable(p.text) && findWholeSentences(chapter, p.basedOn ?? ''))
    out.push({ ...credit, id: quoteId('r', p.text), text: p.text.trim(), category: category(p.category), attribution: 'paraphrase' });
  const o = answer.original;
  if (o?.text && usable(o.text))
    out.push({ id: quoteId('a', o.text), text: o.text.trim(), author: null, category: category(o.category), tags: [], weight: 1, provider: 'gemini', attribution: 'ai' });
  return out;
}

async function fromBooks(library, key) {
  const refs = [...new Map(library.map((q) => [q.ref, q])).values()];
  const book = refs[Math.floor(Math.random() * refs.length)];
  const [repo, file] = book.ref.split('/');
  const res = await fetch(`https://raw.githubusercontent.com/standardebooks/${repo}/master/src/epub/text/${file}.xhtml`, { signal: AbortSignal.timeout(20_000) });
  if (!res.ok) throw new Error(`book: HTTP ${res.status}`);
  const text = extractText(await res.text());
  const start = Math.floor(Math.random() * Math.max(1, text.length - 24_000));
  const chapter = text.slice(start, start + 24_000);
  return vetAi(await askGemini(chapter, book, key), chapter, book);
}

export function mergeFeed(previous, incoming, library, now = new Date().toISOString()) {
  const seen = new Set([...library, ...previous].map((q) => normalize(q.text)));
  const fresh = incoming.filter((q) => {
    const key = normalize(q.text);
    return !seen.has(key) && seen.add(key);
  });
  return [...fresh.map((q) => ({ ...q, addedAt: now })), ...previous].slice(0, MAX_ITEMS);
}

async function main() {
  const library = JSON.parse(readFileSync(LIBRARY, 'utf8'));
  const feed = JSON.parse(readFileSync(FEED, 'utf8'));
  const known = new Set([...library, ...feed.quotes].map((q) => normalize(q.text)));
  const incoming = [];
  try {
    const zen = (await twice(() => fromZenQuotes())).filter((q) => !known.has(normalize(q.text))).slice(0, ZEN_PER_DAY);
    incoming.push(...zen);
    console.log(`ZenQuotes: ${zen.length} new`);
  } catch (error) {
    console.warn(`::warning::ZenQuotes skipped: ${error.message}`);
  }
  if (process.env.GEMINI_API_KEY) {
    try {
      const found = await twice(() => fromBooks(library, process.env.GEMINI_API_KEY));
      incoming.push(...found);
      console.log(`Gemini: ${found.length} passed the checks`);
    } catch (error) {
      console.warn(`::warning::AI discovery skipped: ${error.message}`);
    }
  } else console.log('AI discovery is off (no GEMINI_API_KEY secret).');

  const quotes = mergeFeed(feed.quotes, incoming, library);
  if (quotes.length === feed.quotes.length && !incoming.length) return console.log('Nothing new.');
  writeFileSync(FEED, `${JSON.stringify({ updatedAt: new Date().toISOString(), quotes }, null, 1)}\n`);
  console.log(`Feed now holds ${quotes.length} quotes.`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
