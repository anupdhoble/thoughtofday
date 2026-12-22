import { useState } from 'react';
import { X } from 'lucide-react';
import { Link } from 'react-router';
import { Empty, Loading, PageHeader } from '../components/Page.tsx';
import { QuoteCard, QuoteGrid } from '../components/QuoteCard.tsx';
import { SyncNote } from '../components/SyncNote.tsx';
import { localDate } from '../lib/daily.ts';
import { useUserData } from '../state/UserDataContext.tsx';
import type { HistoryEntry } from '../types.ts';

export function History() {
  const { data, sync, timeZone, removeItem, clearHistory } = useUserData();
  const [copiedOnly, setCopiedOnly] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const all = Object.values(data.history).sort((a, b) => b.at - a.at);
  const shown = copiedOnly ? all.filter((h) => h.copies) : all;
  const groups = new Map<string, HistoryEntry[]>();
  for (const h of shown) {
    const day = localDate(new Date(h.at), timeZone);
    groups.set(day, [...(groups.get(day) ?? []), h]);
  }
  const label = (day: string) => new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${day}T12:00:00Z`));
  return (
    <>
      <PageHeader title="History">Every thought you have been shown or copied, most recent first.</PageHeader>
      <SyncNote />
      {sync === 'connecting' ? <Loading label="Loading your history…" /> : !all.length ? (
        <Empty title="Nothing here yet" action={<Link to="/" className="btn btn-solid">See today’s thought</Link>}>Thoughts you view on the home page are listed here.</Empty>
      ) : (
        <>
          <div className="mb-8 flex flex-wrap items-center gap-2">
            <button className="chip" aria-pressed={!copiedOnly} onClick={() => setCopiedOnly(false)}>All</button>
            <button className="chip" aria-pressed={copiedOnly} onClick={() => setCopiedOnly(true)}>Copied</button>
            <span className="flex-1" />
            {confirming ? (
              <><span className="text-sm">Remove all {all.length}?</span>
                <button className="chip" onClick={() => { clearHistory(); setConfirming(false); }}>Yes, clear</button>
                <button className="chip" onClick={() => setConfirming(false)}>Keep</button></>
            ) : <button className="chip" onClick={() => setConfirming(true)}>Clear history</button>}
          </div>
          {!shown.length && <Empty title="No copied thoughts yet">Copy one and it will be marked here.</Empty>}
          <div className="space-y-10">
            {[...groups].map(([day, entries]) => (
              <section key={day}>
                <h2 className="mb-4 font-semibold">{label(day)}</h2>
                <QuoteGrid>
                  {entries.map((h) => (
                    <QuoteCard key={h.quote.id} quote={h.quote} note={h.copies ? `Copied ${h.copies === 1 ? 'once' : `${h.copies} times`}` : undefined}
                      actions={<button className="icon-btn" aria-label="Remove from history" onClick={() => removeItem('history', h.quote.id)}><X size={17} /></button>} />
                  ))}
                </QuoteGrid>
              </section>
            ))}
          </div>
        </>
      )}
    </>
  );
}
