import { normalize } from './text.ts';

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** Readable text of a Standard Ebooks chapter file. */
export function extractText(xhtml: string): string {
  return (xhtml.split('<body').pop() ?? '')
    .replace(/^[^>]*>/, '')
    .replace(/<a[^>]*noteref[\s\S]*?<\/a>/g, '')
    .replace(/<\/?(abbr|b|em|i|span|strong|a|cite|q)\b[^>]*>/g, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&#x([0-9a-f]+);/gi, (_, h: string) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&(\w+);/g, (m, name: string) => ENTITIES[name] ?? m)
    .replace(/[\u2060\ufeff\u200a]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export const containsVerbatim = (source: string, quote: string): boolean =>
  ` ${normalize(source)} `.includes(` ${normalize(quote)} `);

export const sentences = (text: string): string[] =>
  text.split(/(?<=[.!?][”’"]?)\s+(?=[“‘"]?\p{Lu})/u).map((s) => s.trim()).filter(Boolean);

/**
 * Finds one to three whole sentences that match `candidate` exactly and returns them as the
 * source prints them. Whole sentences only: a clipped clause can reverse an author's meaning.
 */
export function findWholeSentences(source: string, candidate: string): string | null {
  const wanted = normalize(candidate);
  if (!wanted) return null;
  const all = sentences(source);
  for (let i = 0; i < all.length; i++) {
    let joined = '';
    for (let n = 0; n < 3 && i + n < all.length; n++) {
      joined = `${joined} ${all[i + n]}`.trim();
      if (normalize(joined) === wanted) return joined.replace(/^[“”‘"]+|[“”"]+$/g, '').trim();
    }
  }
  return null;
}
