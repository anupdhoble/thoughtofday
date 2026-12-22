/**
 * How far an attribution can be trusted. Every quote carries exactly one of these
 * and the UI always shows it.
 *
 * verified   – text was matched word for word against the linked source
 * uncertain  – credited to this author by a quote collection, original not checked
 * paraphrase – an author's idea reworded; never shown as their words
 * ai         – an original AI-written thought with no human author
 * personal   – written or added by the signed-in user
 */
export type Attribution = 'verified' | 'uncertain' | 'paraphrase' | 'ai' | 'personal';

export interface Quote {
  id: string;
  text: string;
  /** null means the author is unknown, or that there is none (AI thoughts). */
  author: string | null;
  category: string;
  tags: string[];
  attribution: Attribution;
  /** Book, play or speech the line comes from. */
  work?: string;
  sourceUrl?: string;
  /** Which provider supplied the quote. */
  provider: string;
  /** 1–3, how widely quoted the line is. */
  weight: number;
  /** ISO date; only set for quotes that arrived after launch. */
  addedAt?: string;
}

export interface FavoriteEntry { quote: Quote; at: number }
export interface HistoryEntry { quote: Quote; at: number; copies: number; copiedAt: number | null }
export interface PersonalEntry { quote: Quote; at: number }

export type CopyStyle = 'author' | 'quote';

export interface Preferences {
  categories: string[];
  /** Only offer verified quotes for the daily thought and "Next thought". */
  verifiedOnly: boolean;
  copyStyle: CopyStyle;
  /** IANA zone, or null to follow the device. */
  timeZone: string | null;
}

export const DEFAULT_PREFERENCES: Preferences = {
  categories: [],
  verifiedOnly: true,
  copyStyle: 'author',
  timeZone: null,
};

export interface UserData {
  favorites: Record<string, FavoriteEntry>;
  history: Record<string, HistoryEntry>;
  personalQuotes: Record<string, PersonalEntry>;
  preferences: Preferences;
  /** Local dates (YYYY-MM-DD) on which the app was opened, newest last. */
  visits: string[];
}

export const EMPTY_USER_DATA: UserData = {
  favorites: {},
  history: {},
  personalQuotes: {},
  preferences: DEFAULT_PREFERENCES,
  visits: [],
};
