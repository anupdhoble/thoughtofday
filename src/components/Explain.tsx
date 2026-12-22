import { createContext, useCallback, useContext, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Lightbulb, SendHorizontal, X } from 'lucide-react';
import { AI_ENABLED } from '../config/firebase.ts';
import { MAX_QUESTION, MAX_TURNS, QUICK_QUESTIONS, aiMessage, cachedExplanation, rememberExplanation, type Explanation, type Turn } from '../lib/explain.ts';
import { creditLine } from '../lib/text.ts';
import type { Quote } from '../types.ts';
import { AttributionBadge } from './AttributionBadge.tsx';

const ExplainContext = createContext<(quote: Quote) => void>(() => undefined);
const gemini = () => import('../lib/gemini.ts');

export function ExplainProvider({ children }: { children: ReactNode }) {
  const [quote, setQuote] = useState<Quote | null>(null);
  const close = useCallback(() => setQuote(null), []);
  return (
    <ExplainContext value={setQuote}>
      {children}
      {quote && <ExplainDialog key={quote.id} quote={quote} onClose={close} />}
    </ExplainContext>
  );
}

export function ExplainButton({ quote, className = 'icon-btn', label = false }: { quote: Quote; className?: string; label?: boolean }) {
  const open = useContext(ExplainContext);
  if (!AI_ENABLED) return null;
  return (
    <button className={className} aria-label="What it means" title="What it means" aria-haspopup="dialog" onClick={() => open(quote)}>
      <Lightbulb size={18} aria-hidden />{label && 'What it means'}
    </button>
  );
}

function ExplainDialog({ quote, onClose }: { quote: Quote; onClose(): void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const alive = useRef(true);
  const [explanation, setExplanation] = useState<Explanation | undefined>(() => cachedExplanation(quote));
  const [attempt, setAttempt] = useState(0);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState('');

  useEffect(() => {
    alive.current = true;
    const node = dialog.current!;
    if (!node.open) node.showModal();
    document.body.style.overflow = 'hidden';
    return () => { alive.current = false; document.body.style.overflow = ''; };
  }, []);

  useEffect(() => {
    if (explanation) return;
    let current = true;
    setError('');
    // The short wait means a mistaken tap, closed at once, costs no request.
    const timer = setTimeout(() => {
      gemini().then((m) => m.explain(quote)).then(
        (value) => { rememberExplanation(quote, value); if (current) setExplanation(value); },
        (reason: unknown) => { console.warn('Gemini', reason); if (current) setError(aiMessage(reason)); },
      );
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [quote, explanation, attempt]);

  useEffect(() => { if (pending || turns.length) end.current?.scrollIntoView({ block: 'nearest' }); }, [pending, turns, error]);

  const ask = async (question: string) => {
    const q = question.trim();
    if (!q || pending || !explanation) return;
    setPending(q);
    setError('');
    try {
      const answer = await (await gemini()).ask(quote, explanation, turns, q);
      if (!alive.current) return;
      setTurns((t) => [...t, { question: q, answer }]);
      setDraft('');
    } catch (reason) {
      console.warn('Gemini', reason);
      if (alive.current) setError(aiMessage(reason));
    } finally {
      if (alive.current) setPending(null);
    }
  };
  const submit = (e: FormEvent) => { e.preventDefault(); void ask(draft); };
  const left = QUICK_QUESTIONS.filter((q) => q !== pending && !turns.some((t) => t.question === q));
  const full = turns.length >= MAX_TURNS;

  return (
    <dialog ref={dialog} onClose={onClose} onClick={(e) => { if (e.target === dialog.current) dialog.current?.close(); }} aria-labelledby="explain-title"
      className="m-auto mb-0 max-h-[92dvh] w-full max-w-full rounded-t-3xl border border-line bg-card text-ink shadow-2xl backdrop:bg-black/50 sm:mb-auto sm:max-h-[86dvh] sm:max-w-2xl sm:rounded-3xl">
      <div className="flex max-h-[inherit] flex-col">
        <header className="flex items-center justify-between gap-4 px-6 pt-4 sm:px-8 sm:pt-6">
          <h2 id="explain-title" className="font-semibold">What it means</h2>
          <button className="icon-btn -mr-2.5" aria-label="Close" onClick={() => dialog.current?.close()}><X size={19} /></button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto px-6 pb-5 sm:px-8">
          <blockquote className="quote mt-1 text-2xl leading-[1.25] sm:text-[1.75rem]">{quote.text}</blockquote>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 text-sm"><span className="font-semibold">{creditLine(quote)}</span><AttributionBadge kind={quote.attribution} /></p>

          <div aria-live="polite" className="mt-6 border-t border-line pt-5 leading-relaxed">
            {explanation ? (
              <div className="space-y-4">
                <p className="text-[1.0625rem]">{explanation.meaning}</p>
                {explanation.context && <div><h3 className="text-sm font-semibold text-gold">Background</h3><p>{explanation.context}</p></div>}
                {explanation.atWork && <div><h3 className="text-sm font-semibold text-gold">At work</h3><p>{explanation.atWork}</p></div>}
              </div>
            ) : !error && <p className="text-soft">Reading between the lines…</p>}
            {turns.map((t, i) => (
              <div key={i} className="mt-5 border-t border-line pt-4"><p className="font-semibold">{t.question}</p><p className="mt-1 whitespace-pre-line">{t.answer}</p></div>
            ))}
            {pending && <div className="mt-5 border-t border-line pt-4"><p className="font-semibold">{pending}</p><p className="mt-1 text-soft">Thinking…</p></div>}
            {error && (
              <p role="alert" className="mt-4 rounded-xl bg-wash px-4 py-3 text-sm">{error}{!explanation && <> <button className="link" onClick={() => setAttempt((n) => n + 1)}>Try again</button></>}</p>
            )}
          </div>
          <div ref={end} />
        </div>

        <footer className="border-t border-line px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">
          {full ? <p className="text-sm text-soft">That is the most questions for one sitting. Close and reopen to start again.</p> : (
            <>
              {left.length > 0 && (
                <div className="no-scrollbar -mx-6 mb-3 flex gap-2 overflow-x-auto px-6 sm:mx-0 sm:flex-wrap sm:px-0">
                  {left.map((q) => <button key={q} className="chip shrink-0" disabled={!explanation || !!pending} onClick={() => void ask(q)}>{q}</button>)}
                </div>
              )}
              <form onSubmit={submit} className="flex gap-2">
                <input aria-label="Ask about this thought" placeholder="Ask about this thought" className="field" maxLength={MAX_QUESTION} value={draft} onChange={(e) => setDraft(e.target.value)} />
                <button className="btn btn-solid px-4" aria-label="Send" disabled={!draft.trim() || !explanation || !!pending}><SendHorizontal size={18} /></button>
              </form>
            </>
          )}
          <p className="mt-3 text-[0.8125rem] text-soft">Answers are written by Google Gemini and can be wrong. Your questions are sent to Google, so leave out anything confidential.</p>
        </footer>
      </div>
    </dialog>
  );
}
