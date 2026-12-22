import raw from '../data/library.json';
import type { Quote } from '../types.ts';
import { CollectionProvider } from './collection.ts';

interface LibraryEntry {
  id: string; text: string; author: string; category: string; tags: string[];
  work: string; sourceUrl: string; weight?: number;
}

export const LIBRARY: Quote[] = (raw as LibraryEntry[]).map((e) => ({
  id: e.id, text: e.text, author: e.author, category: e.category, tags: e.tags,
  work: e.work, sourceUrl: e.sourceUrl, attribution: 'verified', provider: 'library', weight: e.weight ?? 2,
}));

/** Ships inside the bundle, so the app always has something to show. */
class LibraryProvider extends CollectionProvider {
  readonly id = 'library';
  readonly name = 'Verified library';
  readonly homepage = 'https://standardebooks.org';
  readonly note = 'Lines matched word for word against public-domain books from Standard Ebooks. Built in, so it works offline.';
  protected load() { return Promise.resolve(LIBRARY); }
}

export const libraryProvider = new LibraryProvider();
