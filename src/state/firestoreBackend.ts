// Loaded on demand after sign-in.
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getFirestore, initializeFirestore, limit, onSnapshot,
  orderBy, query, setDoc, writeBatch, type Firestore,
} from 'firebase/firestore';
import { DATA_ROOT, USE_EMULATORS } from '../config/firebase.ts';
import { app } from '../lib/firebaseAuth.ts';
import type { GlobalQuote } from '../lib/globalQuotes.ts';
import { DEFAULT_PREFERENCES, EMPTY_USER_DATA, type UserData } from '../types.ts';
import { HISTORY_LIMIT, type Backend, type ItemCollection } from './backend.ts';

let instance: Firestore | null = null;
function db(): Firestore {
  if (instance) return instance;
  try {
    instance = initializeFirestore(app, { ignoreUndefinedProperties: true });
    if (USE_EMULATORS) connectFirestoreEmulator(instance, '127.0.0.1', 8080);
  } catch {
    instance = getFirestore(app); // already initialised (hot reload)
  }
  return instance;
}

const ITEMS: ItemCollection[] = ['favorites', 'history', 'personalQuotes'];

export class FirestoreBackend implements Backend {
  private readonly root: string;
  constructor(uid: string) { this.root = `${DATA_ROOT}/users/${uid}`; }

  subscribe(onData: (data: UserData) => void, onError: (error: unknown) => void): () => void {
    let data: UserData = EMPTY_USER_DATA;
    const waiting = new Set<string>([...ITEMS, 'settings']);
    const publish = (key: string, patch: Partial<UserData>) => {
      data = { ...data, ...patch };
      waiting.delete(key);
      if (!waiting.size) onData(data);
    };
    const stops = ITEMS.map((name) =>
      onSnapshot(
        query(collection(db(), `${this.root}/${name}`), orderBy('at', 'desc'), limit(name === 'history' ? HISTORY_LIMIT : 1000)),
        (snap) => publish(name, { [name]: Object.fromEntries(snap.docs.map((d) => [d.id, d.data()])) }),
        onError,
      ),
    );
    stops.push(
      onSnapshot(
        collection(db(), `${this.root}/preferences`),
        (snap) => {
          const docs = Object.fromEntries(snap.docs.map((d) => [d.id, d.data()]));
          publish('settings', {
            preferences: { ...DEFAULT_PREFERENCES, ...docs.main },
            visits: (docs.activity?.visits as string[] | undefined) ?? [],
          });
        },
        onError,
      ),
    );
    return () => stops.forEach((stop) => stop());
  }

  async put<K extends ItemCollection>(name: K, id: string, value: UserData[K][string]): Promise<void> {
    await setDoc(doc(db(), `${this.root}/${name}/${id}`), value);
  }

  async remove(name: ItemCollection, id: string): Promise<void> {
    await deleteDoc(doc(db(), `${this.root}/${name}/${id}`));
  }

  async set<K extends 'preferences' | 'visits'>(key: K, value: UserData[K]): Promise<void> {
    if (key === 'visits') await setDoc(doc(db(), `${this.root}/preferences/activity`), { visits: value });
    else await setDoc(doc(db(), `${this.root}/preferences/main`), value as UserData['preferences']);
  }

  /** Moves what a guest saved on this device into the account. Existing cloud items win. */
  async merge(guest: UserData, cloud: UserData): Promise<void> {
    const writes: [string, object][] = [];
    for (const name of ITEMS)
      for (const [id, value] of Object.entries(guest[name]))
        if (!cloud[name][id]) writes.push([`${name}/${id}`, value]);
    if (!cloud.preferences.categories.length && guest.preferences.categories.length)
      writes.push(['preferences/main', guest.preferences]);
    const visits = [...new Set([...cloud.visits, ...guest.visits])].sort().slice(-400);
    if (visits.length > cloud.visits.length) writes.push(['preferences/activity', { visits }]);
    for (let i = 0; i < writes.length; i += 400) {
      const batch = writeBatch(db());
      for (const [path, value] of writes.slice(i, i + 400)) batch.set(doc(db(), `${this.root}/${path}`), value);
      await batch.commit();
    }
  }
}

export async function checkAdmin(uid: string): Promise<boolean> {
  return (await getDoc(doc(db(), `${DATA_ROOT}/admins/${uid}`))).exists();
}

/** Both calls are rejected by the security rules unless the caller is an admin. */
export async function saveGlobalQuotes(quotes: GlobalQuote[]): Promise<void> {
  for (let i = 0; i < quotes.length; i += 400) {
    const batch = writeBatch(db());
    for (const { id, ...rest } of quotes.slice(i, i + 400)) batch.set(doc(db(), `${DATA_ROOT}/quotes/${id}`), rest);
    await batch.commit();
  }
}
export const deleteGlobalQuote = (id: string): Promise<void> => deleteDoc(doc(db(), `${DATA_ROOT}/quotes/${id}`));
