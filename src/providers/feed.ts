import type { Quote } from '../types.ts';
import { CollectionProvider } from './collection.ts';

interface Feed { updatedAt: string | null; quotes: Quote[] }

/**
 * Static JSON written by the scheduled GitHub Actions job (scripts/refresh-feed.mjs).
 * Sources that need a secret or block browsers are called there, never from the page.
 */
class FeedProvider extends CollectionProvider {
  readonly id = 'feed';
  readonly name = 'Daily feed';
  readonly homepage = 'https://zenquotes.io/';
  readonly note = 'Fresh lines collected each morning by a scheduled job. Inspirational quotes provided by ZenQuotes API, plus optional AI finds.';
  protected async load(): Promise<Quote[]> {
    const res = await fetch(`${import.meta.env.BASE_URL}feed.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`Feed returned ${res.status}`);
    return ((await res.json()) as Feed).quotes;
  }
}

export const feedProvider = new FeedProvider();
