import { useMemo, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { Empty, Loading, PageHeader } from '../components/Page.tsx';
import { QuoteCard, QuoteGrid } from '../components/QuoteCard.tsx';
import { SyncNote } from '../components/SyncNote.tsx';
import { CATEGORIES } from '../config/categories.ts';
import { classify, matches } from '../lib/classify.ts';
import { TEAMS_LIMIT } from '../lib/text.ts';
import { useToast } from '../state/ToastContext.tsx';
import { useUserData } from '../state/UserDataContext.tsx';
import type { Quote } from '../types.ts';

export function Favorites() {
  const { data, sync } = useUserData();
  const [params, setParams] = useSearchParams();
  const mine = params.get('tab') === 'mine';
  const tabs = [['Saved', Object.keys(data.favorites).length], ['My thoughts', Object.keys(data.personalQuotes).length]] as const;
  return (
    <>
      <PageHeader title="Favorites">Thoughts you have kept, and ones you wrote yourself.</PageHeader>
      <SyncNote />
      <div className="mb-6 flex gap-2" role="group" aria-label="Show">
        {tabs.map(([label, n], i) => (
          <button key={label} className="chip" aria-pressed={mine === !!i} onClick={() => setParams(i ? { tab: 'mine' } : {}, { replace: true })}>{label} <span className="opacity-70">{n}</span></button>
        ))}
      </div>
      {sync === 'connecting' ? <Loading label="Loading your favorites…" /> : mine ? <Mine /> : <Saved />}
    </>
  );
}

function Saved() {
  const { data } = useUserData();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('');
  const all = useMemo(() => Object.values(data.favorites).sort((a, b) => b.at - a.at), [data.favorites]);
  const categories = [...new Set(all.map((f) => f.quote.category))].sort();
  const shown = all.filter((f) => (!category || f.quote.category === category) && matches(f.quote, query));
  if (!all.length)
    return <Empty title="No favorites yet" action={<Link to="/explore/" className="btn btn-solid">Find one</Link>}>Tap the heart on any thought and it will be waiting here.</Empty>;
  return (
    <>
      <div className="mb-6 grid gap-3 sm:grid-cols-[1fr_16rem]">
        <input type="search" aria-label="Search favorites" placeholder="Search favorites" className="field" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select aria-label="Filter by category" className="field" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="">All categories</option>{categories.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>
      {shown.length ? <QuoteGrid>{shown.map((f) => <QuoteCard key={f.quote.id} quote={f.quote} />)}</QuoteGrid>
        : <Empty title="No saved thought matches">Try a different word or category.</Empty>}
    </>
  );
}

function Mine() {
  const { data, savePersonal, removeItem } = useUserData();
  const toast = useToast();
  const [editing, setEditing] = useState<Quote | 'new' | null>(null);
  const items = Object.values(data.personalQuotes).sort((a, b) => b.at - a.at);
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const text = String(form.get('text')).trim().replace(/^["“]|["”]$/g, '');
    if (!text) return;
    savePersonal(
      { text, author: String(form.get('author')).trim(), category: String(form.get('category')) || classify(text)[0] || 'Life Philosophy' },
      editing === 'new' || !editing ? undefined : editing.id,
    );
    setEditing(null);
    toast('Saved to your collection.');
  };
  const current = editing === 'new' ? null : editing;
  return (
    <>
      {editing ? (
        <form key={current?.id ?? 'new'} onSubmit={submit} className="panel mb-8 grid gap-4 p-5 sm:grid-cols-2 sm:p-6">
          <label className="text-sm text-soft sm:col-span-2">Thought
            <textarea name="text" required autoFocus maxLength={TEAMS_LIMIT - 40} rows={3} defaultValue={current?.text} className="field quote mt-1 text-xl" />
          </label>
          <label className="text-sm text-soft">Author (leave empty if unknown)<input name="author" maxLength={80} defaultValue={current?.author ?? ''} className="field mt-1" /></label>
          <label className="text-sm text-soft">Category
            <select name="category" defaultValue={current?.category ?? ''} className="field mt-1"><option value="">Choose for me</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <div className="flex gap-2 sm:col-span-2"><button className="btn btn-solid">Save thought</button><button type="button" className="btn btn-quiet" onClick={() => setEditing(null)}>Cancel</button></div>
        </form>
      ) : <button className="btn btn-solid mb-8" onClick={() => setEditing('new')}><Plus size={17} aria-hidden /> Add a thought</button>}
      {items.length ? (
        <QuoteGrid>
          {items.map(({ quote }) => (
            <QuoteCard key={quote.id} quote={quote} actions={<>
              <button className="icon-btn" aria-label="Edit" onClick={() => { setEditing(quote); window.scrollTo({ top: 0 }); }}><Pencil size={17} /></button>
              <button className="icon-btn" aria-label="Delete" onClick={() => removeItem('personalQuotes', quote.id)}><Trash2 size={17} /></button>
            </>} />
          ))}
        </QuoteGrid>
      ) : !editing && <Empty title="Your own collection">Add a line of your own, or one you heard and want to keep.</Empty>}
    </>
  );
}
