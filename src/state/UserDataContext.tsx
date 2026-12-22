import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { deviceTimeZone, localDate } from '../lib/daily.ts';
import { quoteId } from '../lib/text.ts';
import { EMPTY_USER_DATA, type Preferences, type Quote, type UserData } from '../types.ts';
import { useAuth } from './AuthContext.tsx';
import { LocalBackend, clearGuest, readGuest, type Backend, type ItemCollection } from './backend.ts';
import { useToast } from './ToastContext.tsx';

/** cloud: synced · blocked: Firestore refused, so data is kept on this device */
export type SyncStatus = 'connecting' | 'cloud' | 'blocked';

interface UserDataValue {
  data: UserData;
  sync: SyncStatus;
  isAdmin: boolean;
  timeZone: string;
  isFavorite(id: string): boolean;
  toggleFavorite(quote: Quote): void;
  recordSeen(quote: Quote): void;
  recordCopied(quote: Quote): void;
  removeItem(collection: ItemCollection, id: string): void;
  clearHistory(): void;
  savePersonal(input: { text: string; author: string; category: string }, id?: string): void;
  setPreferences(patch: Partial<Preferences>): void;
}

const UserDataContext = createContext<UserDataValue | null>(null);
export const useUserData = () => useContext(UserDataContext)!;

/** Plain copy without `undefined`, which Firestore does not accept inside documents. */
const snapshot = (q: Quote): Quote => JSON.parse(JSON.stringify(q)) as Quote;

export function UserDataProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const toast = useToast();
  const uid = user?.uid ?? null;
  const [data, setData] = useState<UserData>(EMPTY_USER_DATA);
  const [sync, setSync] = useState<SyncStatus>('connecting');
  const [isAdmin, setIsAdmin] = useState(false);
  const backend = useRef<Backend | null>(null);
  const waiting = useRef<((b: Backend) => Promise<void>)[]>([]);
  const latest = useRef(data);
  latest.current = data;

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    const receive = (next: UserData) => { latest.current = next; setData(next); };
    const goLocal = () => {
      stop?.();
      const local = new LocalBackend();
      backend.current = local;
      stop = local.subscribe(receive);
      setSync('blocked');
    };
    setIsAdmin(false);
    if (!uid) return; // the sign-in page is showing
    setSync('connecting');
    const fail = (error: unknown) => {
      if (cancelled || backend.current instanceof LocalBackend) return;
      console.warn('Cloud sync is unavailable; saving on this device instead.', error);
      goLocal();
    };
    backend.current = null;
    import('./firestoreBackend.ts').then((m) => {
      if (cancelled) return;
      const cloud = new m.FirestoreBackend(uid);
      let merged = false;
      stop = cloud.subscribe((next) => {
        if (cancelled) return;
        receive(next);
        if (merged) return;
        merged = true;
        backend.current = cloud;
        setSync('cloud');
        const guest = readGuest();
        cloud.merge(guest, next).then(clearGuest, fail);
      }, fail);
      m.checkAdmin(uid).then((ok) => { if (!cancelled) setIsAdmin(ok); }, () => undefined);
    }).catch(fail);
    return () => { cancelled = true; stop?.(); };
  }, [uid]);

  /** Actions read `latest` when they run, so ones queued during connection see the synced data. */
  const write = useCallback((action: (b: Backend) => Promise<void>) => {
    if (!backend.current) {
      waiting.current.push(action);
      return;
    }
    action(backend.current).catch((error: unknown) => {
      console.warn('Save failed', error);
      toast('That could not be saved. Please try again.', 'error');
    });
  }, [toast]);

  useEffect(() => {
    if (sync !== 'connecting') for (const action of waiting.current.splice(0)) write(action);
  }, [sync, write]);

  const timeZone = data.preferences.timeZone ?? deviceTimeZone();

  // Count today as visited once the store is ready.
  useEffect(() => {
    if (sync === 'connecting') return;
    const today = localDate(new Date(), timeZone);
    if (!data.visits.includes(today)) write((b) => b.set('visits', [...data.visits, today].sort().slice(-400)));
  }, [sync, timeZone, data.visits, write]);

  const value = useMemo<UserDataValue>(() => {
    const touch = (quote: Quote, copied: boolean) => {
      const now = Date.now();
      write(async (b) => {
        const previous = latest.current.history[quote.id];
        // One entry per quote. Re-seeing the same line within the hour is not worth a write.
        if (!copied && previous && now - previous.at < 3_600_000) return;
        await b.put('history', quote.id, {
          quote: snapshot(quote), at: now,
          copies: (previous?.copies ?? 0) + (copied ? 1 : 0),
          copiedAt: copied ? now : previous?.copiedAt ?? null,
        });
      });
    };
    return {
      data, sync, isAdmin, timeZone,
      isFavorite: (id) => id in data.favorites,
      toggleFavorite: (quote) => {
        write((b) => (quote.id in latest.current.favorites
          ? b.remove('favorites', quote.id)
          : b.put('favorites', quote.id, { quote: snapshot(quote), at: Date.now() })));
      },
      recordSeen: (quote) => touch(quote, false),
      recordCopied: (quote) => touch(quote, true),
      removeItem: (collection, id) => write((b) => b.remove(collection, id)),
      clearHistory: () => {
        const ids = Object.keys(latest.current.history);
        write(async (b) => { for (const id of ids) await b.remove('history', id); });
      },
      savePersonal: ({ text, author, category }, id) => {
        const key = id ?? quoteId('p', text);
        const at = latest.current.personalQuotes[key]?.at ?? Date.now();
        write((b) => b.put('personalQuotes', key, {
          at,
          quote: { id: key, text, author: author || null, category, tags: [], attribution: 'personal', provider: 'personal', weight: 1 },
        }));
      },
      setPreferences: (patch) => write((b) => b.set('preferences', { ...latest.current.preferences, ...patch })),
    };
  }, [data, sync, isAdmin, timeZone, write]);

  return <UserDataContext value={value}>{children}</UserDataContext>;
}
