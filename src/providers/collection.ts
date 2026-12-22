import type { Quote } from '../types.ts';
import type { AuthorDetails, QuoteProvider } from './types.ts';
import { matches } from '../lib/classify.ts';
import { pickDaily } from '../lib/daily.ts';

export const wikipediaSearch = (name: string): string =>
  `https://en.wikipedia.org/wiki/Special:Search?search=${encodeURIComponent(name)}`;

/**
 * Base for sources that hand over a whole collection at once. Subclasses only implement
 * `load`; it runs once and is retried after a failure.
 */
export abstract class CollectionProvider implements QuoteProvider {
  abstract readonly id: string;
  abstract readonly name: string;
  abstract readonly homepage: string;
  abstract readonly note: string;
  protected abstract load(): Promise<Quote[]>;

  private pending: Promise<Quote[]> | null = null;

  all(): Promise<Quote[]> {
    this.pending ??= this.load().catch((error: unknown) => {
      this.pending = null;
      throw error;
    });
    return this.pending;
  }

  async fetchDailyQuote(date: string): Promise<Quote | undefined> {
    return pickDaily(await this.all(), date);
  }

  async fetchRandomQuote(exclude: ReadonlySet<string> = new Set()): Promise<Quote | undefined> {
    const all = await this.all();
    const fresh = all.filter((q) => !exclude.has(q.id));
    const pool = fresh.length ? fresh : all;
    return pool[Math.floor(Math.random() * pool.length)];
  }

  async fetchQuotesByCategory(category: string): Promise<Quote[]> {
    return (await this.all()).filter((q) => q.category === category || q.tags.includes(category));
  }

  async searchQuotes(query: string): Promise<Quote[]> {
    return (await this.all()).filter((q) => matches(q, query));
  }

  async getAuthorDetails(author: string): Promise<AuthorDetails | undefined> {
    return { name: author, url: wikipediaSearch(author) };
  }

  getSourceUrl(quote: Quote): string | undefined {
    return quote.sourceUrl;
  }
}
