import type { Quote } from '../types.ts';
import { normalize } from '../lib/text.ts';
import { feedProvider } from './feed.ts';
import { libraryProvider } from './library.ts';
import { openDatasetProvider } from './openDataset.ts';
import type { AuthorDetails, QuoteProvider } from './types.ts';

/** Order matters: when two sources hold the same line, the earlier one wins. */
export const PROVIDERS: QuoteProvider[] = [libraryProvider, feedProvider, openDatasetProvider];

export function dedupe(quotes: Quote[]): Quote[] {
  const seen = new Set<string>();
  return quotes.filter((q) => {
    const key = normalize(q.text);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export async function authorDetails(quote: Quote): Promise<AuthorDetails | undefined> {
  if (!quote.author) return undefined;
  const provider = PROVIDERS.find((p) => p.id === quote.provider) ?? openDatasetProvider;
  return provider.getAuthorDetails(quote.author).catch(() => undefined);
}
