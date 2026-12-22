import type { Quote } from '../types.ts';
import { DATA_ROOT, USE_EMULATORS, firebaseConfig } from '../config/firebase.ts';
import { load, save } from './storage.ts';

/** Owner-managed entry. Same id as an existing quote replaces it; `hidden` removes it. */
export type GlobalQuote = Quote & { hidden?: boolean };

type Value = { stringValue?: string; integerValue?: string; doubleValue?: number; booleanValue?: boolean; nullValue?: null; arrayValue?: { values?: Value[] } };
interface Page { documents?: { name: string; fields?: Record<string, Value> }[]; nextPageToken?: string }

function decode(v: Value): unknown {
  if (v.arrayValue) return (v.arrayValue.values ?? []).map(decode);
  if (v.integerValue !== undefined) return Number(v.integerValue);
  return v.stringValue ?? v.booleanValue ?? v.doubleValue ?? null;
}

export function decodeDocument(name: string, fields: Record<string, Value>): GlobalQuote {
  const f = Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, decode(v)]));
  return { tags: [], weight: 2, provider: 'owner', ...f, id: name.split('/').pop()! } as unknown as GlobalQuote;
}

const TTL = 6 * 3_600_000;

/**
 * Reads the owner's edits over plain REST, so visitors do not download the Firestore SDK
 * just to browse. Results (and failures) are remembered for a few hours to save quota.
 */
export async function fetchGlobalQuotes(force = false): Promise<GlobalQuote[]> {
  const cached = load<{ at: number; quotes: GlobalQuote[] } | null>('global', null);
  if (!force && cached && Date.now() - cached.at < TTL) return cached.quotes;
  const host = USE_EMULATORS ? 'http://127.0.0.1:8080' : 'https://firestore.googleapis.com';
  const quotes: GlobalQuote[] = [];
  try {
    let token = '';
    do {
      const url = `${host}/v1/projects/${firebaseConfig.projectId}/databases/(default)/documents/${DATA_ROOT}/quotes?pageSize=300&key=${firebaseConfig.apiKey}${token && `&pageToken=${token}`}`;
      const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
      if (!res.ok) throw new Error(`Firestore returned ${res.status}`);
      const page = (await res.json()) as Page;
      for (const d of page.documents ?? []) quotes.push(decodeDocument(d.name, d.fields ?? {}));
      token = page.nextPageToken ?? '';
    } while (token);
  } catch {
    save('global', { at: Date.now(), quotes: cached?.quotes ?? [] });
    return cached?.quotes ?? [];
  }
  save('global', { at: Date.now(), quotes });
  return quotes;
}

export function applyGlobal(base: Quote[], edits: GlobalQuote[]): Quote[] {
  const byId = new Map(edits.map((e) => [e.id, e]));
  return [...edits.filter((e) => !e.hidden), ...base.filter((q) => !byId.has(q.id))];
}
