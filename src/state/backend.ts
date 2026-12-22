import { EMPTY_USER_DATA, DEFAULT_PREFERENCES, type UserData } from '../types.ts';
import { drop, load, save } from '../lib/storage.ts';

export type ItemCollection = 'favorites' | 'history' | 'personalQuotes';

/** Where a reader's data lives: this device for guests, Firestore once signed in. */
export interface Backend {
  subscribe(onData: (data: UserData) => void, onError: (error: unknown) => void): () => void;
  put<K extends ItemCollection>(collection: K, id: string, value: UserData[K][string]): Promise<void>;
  remove(collection: ItemCollection, id: string): Promise<void>;
  set<K extends 'preferences' | 'visits'>(key: K, value: UserData[K]): Promise<void>;
}

const KEY = 'guest';
export const HISTORY_LIMIT = 200;

export function readGuest(): UserData {
  const saved = load<Partial<UserData>>(KEY, {});
  return { ...EMPTY_USER_DATA, ...saved, preferences: { ...DEFAULT_PREFERENCES, ...saved.preferences } };
}

export const clearGuest = (): void => drop(KEY);

export function trimHistory(history: UserData['history']): UserData['history'] {
  const entries = Object.entries(history);
  if (entries.length <= HISTORY_LIMIT) return history;
  return Object.fromEntries(entries.sort((a, b) => b[1].at - a[1].at).slice(0, HISTORY_LIMIT));
}

export class LocalBackend implements Backend {
  private listener: ((data: UserData) => void) | null = null;

  subscribe(onData: (data: UserData) => void): () => void {
    this.listener = onData;
    onData(readGuest());
    // Keep two open tabs in step.
    const onStorage = (e: StorageEvent) => { if (e.key === `dt.${KEY}`) onData(readGuest()); };
    window.addEventListener('storage', onStorage);
    return () => {
      this.listener = null;
      window.removeEventListener('storage', onStorage);
    };
  }

  private async write(next: UserData): Promise<void> {
    const ok = save(KEY, next);
    this.listener?.(next);
    if (!ok) throw new Error('This browser is not letting the site save data.');
  }

  async put<K extends ItemCollection>(collection: K, id: string, value: UserData[K][string]): Promise<void> {
    const data = readGuest();
    const items = { ...data[collection], [id]: value } as UserData[K];
    await this.write({ ...data, [collection]: collection === 'history' ? trimHistory(items as UserData['history']) : items });
  }

  async remove(collection: ItemCollection, id: string): Promise<void> {
    const data = readGuest();
    const items = { ...data[collection] };
    delete items[id];
    await this.write({ ...data, [collection]: items });
  }

  async set<K extends 'preferences' | 'visits'>(key: K, value: UserData[K]): Promise<void> {
    await this.write({ ...readGuest(), [key]: value });
  }
}
