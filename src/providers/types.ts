import type { Quote } from '../types.ts';

export interface AuthorDetails { name: string; description?: string; url: string }

/**
 * One source of quotes. The UI only ever talks to the registry, so a source can be added,
 * swapped or go offline without touching a component.
 */
export interface QuoteProvider {
  readonly id: string;
  readonly name: string;
  readonly homepage: string;
  /** Shown in Settings: what the source is and how far it can be trusted. */
  readonly note: string;
  /** Everything this source can offer. Rejects when the source is unreachable. */
  all(signal?: AbortSignal): Promise<Quote[]>;
  fetchDailyQuote(date: string): Promise<Quote | undefined>;
  fetchRandomQuote(exclude?: ReadonlySet<string>): Promise<Quote | undefined>;
  fetchQuotesByCategory(category: string): Promise<Quote[]>;
  searchQuotes(query: string): Promise<Quote[]>;
  getAuthorDetails(author: string): Promise<AuthorDetails | undefined>;
  getSourceUrl(quote: Quote): string | undefined;
}
