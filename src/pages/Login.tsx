import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { CoverArt, coverStyle } from '../components/CoverArt.tsx';
import { fitsStatus } from '../lib/classify.ts';
import { deviceTimeZone, localDate, pickDaily } from '../lib/daily.ts';
import { LIBRARY } from '../providers/library.ts';
import { useAuth, type EmailMode } from '../state/AuthContext.tsx';
import { useTheme } from '../state/theme.ts';

function GoogleMark() {
  return (
    <svg aria-hidden width="19" height="19" viewBox="0 0 48 48">
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

const COPY: Record<EmailMode, { submit: string; working: string }> = {
  signin: { submit: 'Sign in', working: 'Signing in…' },
  create: { submit: 'Create account', working: 'Creating account…' },
  reset: { submit: 'Send reset link', working: 'Sending…' },
};

function EmailForm() {
  const { busy, withEmail } = useAuth();
  const [mode, setMode] = useState<EmailMode>('signin');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [visible, setVisible] = useState(false);
  const go = (next: EmailMode) => { setMode(next); setError(''); setSentTo(''); };

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const address = email.trim();
    setError('');
    setSentTo('');
    const problem = await withEmail(mode, { name: String(form.get('name') ?? '').trim(), email: address, password: String(form.get('password') ?? '') });
    if (problem) setError(problem);
    else if (mode === 'reset') setSentTo(address);
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="space-y-3">
      {mode === 'create' && <label className="block text-sm">Name<input name="name" required maxLength={80} autoComplete="name" className="field mt-1" /></label>}
      <label className="block text-sm">Email<input name="email" type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="field mt-1" /></label>
      {mode !== 'reset' && (
        <div>
          <label htmlFor="password" className="text-sm">Password{mode === 'create' && <span className="text-soft">, at least 8 characters</span>}</label>
          <div className="relative mt-1">
            <input key={mode} id="password" name="password" type={visible ? 'text' : 'password'} required minLength={mode === 'create' ? 8 : undefined}
              autoComplete={mode === 'create' ? 'new-password' : 'current-password'} className="field pr-12" />
            <button type="button" className="icon-btn absolute top-1 right-1" aria-label={visible ? 'Hide password' : 'Show password'} onClick={() => setVisible((v) => !v)}>
              {visible ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>
      )}
      {error && <p role="alert" className="rounded-xl bg-wash px-4 py-3 text-sm">{error}</p>}
      {sentTo && <p role="status" className="rounded-xl bg-wash px-4 py-3 text-sm">If {sentTo} has an account, a reset link is on its way. Check your spam folder too.</p>}
      <button className="btn btn-quiet w-full" disabled={busy}>{busy ? COPY[mode].working : COPY[mode].submit}</button>
      <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-sm">
        {mode === 'signin' ? (
          <><button type="button" className="link py-1" onClick={() => go('create')}>Create an account</button>
            <button type="button" className="link py-1" onClick={() => go('reset')}>Forgot password?</button></>
        ) : <button type="button" className="link py-1" onClick={() => go('signin')}>Back to sign in</button>}
      </div>
    </form>
  );
}

/** Shown instead of the app until someone signs in. The address is kept, so deep links still land. */
export function Login() {
  const { restoring, busy, signIn } = useAuth();
  useTheme();
  const date = localDate(new Date(), deviceTimeZone());
  const quote = pickDaily(LIBRARY.filter((q) => fitsStatus(q.text)), date)!;
  return (
    <main style={coverStyle(date)} className="cover relative isolate flex min-h-dvh flex-col overflow-hidden">
      <CoverArt date={date} />
      <div className="relative mx-auto flex w-full max-w-[76rem] flex-1 flex-col p-6 sm:p-12">
        <div className="flex items-center gap-2.5">
          <img src={`${import.meta.env.BASE_URL}icon.svg`} alt="" width={30} height={30} />
          <h1 className="quote text-[1.375rem] leading-none font-medium">Daily Thought</h1>
        </div>
        {restoring ? (
          <p role="status" className="m-auto text-lg">Opening your thoughts…</p>
        ) : (
          <div className="flex flex-1 flex-col justify-center py-8 sm:mr-44">
            <blockquote className="quote max-w-[17em] text-[1.75rem] leading-[1.12] sm:text-4xl lg:text-5xl" style={{ letterSpacing: '-0.022em' }}>{quote.text}</blockquote>
            <p className="mt-5 text-lg font-semibold">{quote.author}</p>
            <div className="panel mt-8 w-full max-w-md p-6">
              <p>Sign in to pick today’s thought, copy it to Teams and keep your favorites.</p>
              <button className="btn btn-solid mt-5 min-h-13 w-full text-base" disabled={busy} onClick={() => void signIn()}>
                <span className="grid size-7 place-items-center rounded-full bg-white"><GoogleMark /></span>
                Sign in with Google
              </button>
              <p className="my-4 flex items-center gap-3 text-sm text-soft before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">or use your email</p>
              <EmailForm />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
