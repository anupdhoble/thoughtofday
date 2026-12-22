import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Pencil, Plus, Trash2, Upload } from 'lucide-react';
import { ATTRIBUTION } from '../components/AttributionBadge.tsx';
import { Empty, Loading, PageHeader } from '../components/Page.tsx';
import { QuoteCard, QuoteGrid } from '../components/QuoteCard.tsx';
import { CATEGORIES, isCategory } from '../config/categories.ts';
import { matches } from '../lib/classify.ts';
import type { GlobalQuote } from '../lib/globalQuotes.ts';
import { quoteId } from '../lib/text.ts';
import { useAuth } from '../state/AuthContext.tsx';
import { useCatalog } from '../state/CatalogContext.tsx';
import { useToast } from '../state/ToastContext.tsx';
import { useUserData } from '../state/UserDataContext.tsx';
import type { Attribution } from '../types.ts';

const KINDS: Attribution[] = ['verified', 'uncertain', 'paraphrase', 'ai'];
const store = () => import('../state/firestoreBackend.ts');
const safeUrl = (url: unknown): string | undefined => (typeof url === 'string' && /^https:\/\//.test(url.trim()) ? url.trim() : undefined);

/** Checks one imported row; returns a reason when it cannot be used. */
export function parseRow(row: unknown): GlobalQuote | string {
  const r = (row ?? {}) as Record<string, unknown>;
  const text = typeof r.text === 'string' ? r.text.trim() : '';
  if (!text || text.length > 240) return 'text is missing or longer than 240 characters';
  if (typeof r.category !== 'string' || !isCategory(r.category)) return `unknown category "${String(r.category)}"`;
  const attribution = (r.attribution ?? 'uncertain') as Attribution;
  if (!KINDS.includes(attribution)) return `unknown attribution "${String(r.attribution)}"`;
  const author = typeof r.author === 'string' && r.author.trim() ? r.author.trim() : null;
  const sourceUrl = safeUrl(r.sourceUrl);
  if (attribution === 'ai' && author) return 'an AI-generated thought cannot have an author';
  if (attribution === 'verified' && (!author || !sourceUrl)) return 'a verified quote needs an author and an https source link';
  return {
    id: typeof r.id === 'string' && /^[\w-]{1,80}$/.test(r.id) ? r.id : quoteId('g', text),
    text, author, category: r.category, attribution, provider: 'owner', weight: 2,
    tags: Array.isArray(r.tags) ? r.tags.filter((t): t is string => typeof t === 'string').slice(0, 10) : [],
    addedAt: new Date().toISOString(), ...(sourceUrl && { sourceUrl }), ...(typeof r.work === 'string' && r.work && { work: r.work }),
  };
}

export default function Manage() {
  const { user, busy } = useAuth();
  const { isAdmin, sync } = useUserData();
  const { quotes, edits, refreshEdits } = useCatalog();
  const toast = useToast();
  const [editing, setEditing] = useState<GlobalQuote | 'new' | null>(null);
  const [query, setQuery] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  if (busy || sync === 'connecting') return <Loading label="Checking access…" />;
  // This only hides the page. The real check is in firestore.rules, which refuses the writes.
  if (!user || !isAdmin) return <div className="pt-10"><Empty title="Only the site owner can manage quotes">Sign in with an owner account to continue.</Empty></div>;

  const run = async (action: () => Promise<void>, done: string) => {
    setSaving(true);
    try { await action(); await refreshEdits(); toast(done); setEditing(null); setError(''); }
    catch { toast('Firestore refused that change. Please try again.', 'error'); }
    finally { setSaving(false); }
  };
  const save = (q: GlobalQuote[], done: string) => run(async () => (await store()).saveGlobalQuotes(q), done);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    const row = parseRow({ ...form, id: current?.id, tags: (form.tags ?? '').split(',').map((t) => t.trim()).filter(Boolean) });
    if (typeof row === 'string') return setError(`Not saved: ${row}.`);
    void save([row], 'Quote saved.');
  };
  const importFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const rows = JSON.parse(await file.text()) as unknown;
      if (!Array.isArray(rows)) throw new Error('the file must contain a JSON list');
      const parsed = rows.map(parseRow);
      const bad = parsed.findIndex((p) => typeof p === 'string');
      if (bad >= 0) throw new Error(`item ${bad + 1}: ${parsed[bad] as string}`);
      await save(parsed as GlobalQuote[], `${parsed.length} quotes imported.`);
    } catch (e) { setError(`Nothing was imported: ${(e as Error).message}.`); }
  };

  const current = editing === 'new' ? null : editing;
  const own = new Set(edits.map((e) => e.id));
  const hidden = edits.filter((e) => e.hidden);
  const list = (query ? quotes.filter((q) => matches(q, query)) : edits.filter((e) => !e.hidden)).slice(0, 30);
  return (
    <>
      <PageHeader title="Manage quotes">Changes here are public and reach other visitors within about six hours.</PageHeader>
      {error && <p role="alert" className="mb-6 rounded-xl bg-wash px-4 py-3 text-sm">{error}</p>}
      {editing ? (
        <form key={current?.id ?? 'new'} onSubmit={submit} className="panel mb-8 grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
          <label className="text-sm text-soft sm:col-span-2">Quote<textarea name="text" required rows={3} maxLength={240} defaultValue={current?.text} className="field quote mt-1 text-xl" /></label>
          <label className="text-sm text-soft">Author<input name="author" defaultValue={current?.author ?? ''} className="field mt-1" /></label>
          <label className="text-sm text-soft">Work<input name="work" defaultValue={current?.work ?? ''} className="field mt-1" /></label>
          <label className="text-sm text-soft">Category<select name="category" defaultValue={current?.category} className="field mt-1">{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></label>
          <label className="text-sm text-soft">Attribution<select name="attribution" defaultValue={current?.attribution ?? 'uncertain'} className="field mt-1">{KINDS.map((k) => <option key={k} value={k}>{ATTRIBUTION[k].label}</option>)}</select></label>
          <label className="text-sm text-soft">Source link<input name="sourceUrl" type="url" pattern="https://.*" placeholder="https://" defaultValue={current?.sourceUrl ?? ''} className="field mt-1" /></label>
          <label className="text-sm text-soft">Tags, separated by commas<input name="tags" defaultValue={current?.tags.join(', ')} className="field mt-1" /></label>
          <div className="flex gap-2 sm:col-span-2"><button className="btn btn-solid" disabled={saving}>{saving ? 'Saving…' : 'Save quote'}</button><button type="button" className="btn btn-quiet" onClick={() => { setEditing(null); setError(''); }}>Cancel</button></div>
        </form>
      ) : (
        <div className="mb-8 flex flex-wrap gap-2.5">
          <button className="btn btn-solid" onClick={() => setEditing('new')}><Plus size={17} aria-hidden /> Add a quote</button>
          <label className="btn btn-quiet cursor-pointer focus-within:outline-2"><Upload size={16} aria-hidden /> Import JSON
            <input type="file" accept="application/json,.json" className="sr-only" onChange={(e) => { void importFile(e.target.files?.[0]); e.target.value = ''; }} /></label>
        </div>
      )}
      <input type="search" aria-label="Find a quote to edit" placeholder="Find any quote to edit or remove" className="field mb-6" value={query} onChange={(e) => setQuery(e.target.value)} />
      {list.length ? (
        <QuoteGrid>{list.map((q) => (
          <QuoteCard key={q.id} quote={q} actions={<>
            <button className="icon-btn" aria-label="Edit" onClick={() => { setEditing(q); window.scrollTo(0, 0); }}><Pencil size={17} /></button>
            <button className="icon-btn" aria-label="Hide from everyone" disabled={saving} onClick={() => void save([{ ...q, hidden: true }], 'Hidden from everyone.')}><EyeOff size={17} /></button>
            {own.has(q.id) && <button className="icon-btn" aria-label="Delete this edit" disabled={saving} onClick={() => void run(async () => (await store()).deleteGlobalQuote(q.id), 'Deleted.')}><Trash2 size={17} /></button>}
          </>} />))}
        </QuoteGrid>
      ) : <Empty title={query ? 'No quote matches' : 'No edits yet'}>{query ? 'Try fewer words.' : 'Search above to change a built-in quote, or add a new one.'}</Empty>}
      {hidden.length > 0 && (
        <section className="mt-12"><h2 className="quote mb-4 text-2xl">Hidden quotes</h2>
          <ul>{hidden.map((q) => (
            <li key={q.id} className="flex items-center justify-between gap-4 border-t border-line py-3"><span className="quote min-w-0 truncate text-lg">{q.text}</span>
              <button className="btn btn-quiet" disabled={saving} onClick={() => void run(async () => (await store()).deleteGlobalQuote(q.id), 'Restored.')}><Eye size={16} aria-hidden /> Restore</button></li>))}</ul>
        </section>
      )}
    </>
  );
}
