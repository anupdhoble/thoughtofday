import type { Quote } from '../types.ts';
import { classify, fitsStatus, isWorkSafe } from '../lib/classify.ts';
import { CollectionProvider, wikipediaSearch } from './collection.ts';
import type { AuthorDetails } from './types.ts';

interface RawQuote { _id: string; content: string; author: string; tags: string[] }
interface RawAuthor { name: string; link: string; description: string }

// Pinned to a commit, so the files can be cached forever and cannot change under us.
const BASE = 'https://raw.githubusercontent.com/quotable-io/data/20037e8161167d25e971d2dcfe1ee0398eb8eb89/data';
const CACHE = 'dt-dataset-v1';
const SKIP_TAGS = new Set(['Politics', 'Religion', 'War', 'Conservative', 'Faith', 'Sadness', 'Weakness', 'Stupidity', 'Age']);

async function cachedJson<T>(file: string): Promise<T> {
  const url = `${BASE}/${file}`;
  const cache = 'caches' in window ? await caches.open(CACHE).catch(() => null) : null;
  const hit = await cache?.match(url);
  if (hit) return hit.json() as Promise<T>;
  const res = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (!res.ok) throw new Error(`Quote dataset returned ${res.status}`);
  await cache?.put(url, res.clone()).catch(() => undefined);
  return res.json() as Promise<T>;
}

export function fromDataset(rows: RawQuote[]): Quote[] {
  return rows.flatMap((r) => {
    const text = r.content.trim();
    if (!fitsStatus(text) || !isWorkSafe(text) || r.tags.some((t) => SKIP_TAGS.has(t))) return [];
    const [category, ...more] = classify(text);
    if (!category) return [];
    return [{
      id: `q-${r._id}`, text, author: r.author || null, category, tags: more,
      attribution: 'uncertain' as const, provider: 'dataset', weight: 1,
    }];
  });
}

/** The data behind the Quotable API (MIT). The hosted API is unreliable; the data is not. */
class OpenDatasetProvider extends CollectionProvider {
  readonly id = 'dataset';
  readonly name = 'Quotable open dataset';
  readonly homepage = 'https://github.com/quotable-io/data';
  readonly note = 'Around 1,400 short lines from the open Quotable collection. Authors are credited but no original source is given, so these are marked "Unconfirmed".';
  protected async load() { return fromDataset(await cachedJson<RawQuote[]>('quotes.json')); }

  override async getAuthorDetails(author: string): Promise<AuthorDetails | undefined> {
    const hit = (await cachedJson<RawAuthor[]>('authors.json')).find((a) => a.name === author);
    return hit ? { name: hit.name, description: hit.description, url: hit.link } : { name: author, url: wikipediaSearch(author) };
  }
}

export const openDatasetProvider = new OpenDatasetProvider();
