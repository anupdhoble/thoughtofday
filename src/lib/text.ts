import type { CopyStyle, Quote } from '../types.ts';

/** Lower-cased, punctuation-free form used for duplicate detection and matching. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[\u2060\ufeff\u200a\u00ad]/g, '')
    .replace(/['’‘]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
}

/** Small stable string hash (FNV-1a). */
export function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  // Final mix, so near-identical inputs do not produce neighbouring values.
  h ^= h >>> 16;
  h = Math.imul(h, 0x45d9f3b);
  h ^= h >>> 16;
  return h >>> 0;
}

export const quoteId = (prefix: string, text: string): string =>
  `${prefix}-${hash(normalize(text)).toString(36)}${hash([...normalize(text)].reverse().join('')).toString(36)}`;

/** Who the line is credited to, worded so the four kinds can never be confused. */
export function creditLine(q: Quote): string {
  if (q.attribution === 'ai') return 'AI-generated thought';
  if (q.attribution === 'paraphrase') return q.author ? `Paraphrased from ${q.author}` : 'Paraphrased idea';
  return q.author ?? 'Author unknown';
}

export function statusText(q: Quote, style: CopyStyle): string {
  const text = q.text.trim();
  // A paraphrase is not a quotation, so it never gets quotation marks.
  const body = q.attribution === 'paraphrase' ? text : `"${text}"`;
  return style === 'quote' ? body : `${body} — ${creditLine(q)}`;
}

/** Microsoft Teams limits a status message to 280 characters. */
export const TEAMS_LIMIT = 280;
