import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Avatar } from '../components/Avatar.tsx';
import { ATTRIBUTION, AttributionBadge } from '../components/AttributionBadge.tsx';
import { PageHeader } from '../components/Page.tsx';
import { CATEGORY_GROUPS } from '../config/categories.ts';
import { deviceTimeZone } from '../lib/daily.ts';
import { PROVIDERS } from '../providers/registry.ts';
import { useAuth } from '../state/AuthContext.tsx';
import { useCatalog } from '../state/CatalogContext.tsx';
import { useTheme, type Theme } from '../state/theme.ts';
import { useUserData } from '../state/UserDataContext.tsx';
import type { Attribution, CopyStyle } from '../types.ts';

function Section({ id, title, hint, children }: { id?: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section id={id} className="grid scroll-mt-6 gap-x-10 gap-y-4 border-t border-line py-8 md:grid-cols-[17rem_1fr]">
      <div><h2 className="quote text-2xl">{title}</h2>{hint && <p className="mt-1 text-[0.9375rem] text-soft">{hint}</p>}</div>
      <div>{children}</div>
    </section>
  );
}

const ZONES: string[] = typeof Intl.supportedValuesOf === 'function' ? Intl.supportedValuesOf('timeZone') : [];
const SYNC = {
  local: 'Saved on this device only.',
  connecting: 'Connecting to your saved data…',
  cloud: 'Favorites, history and settings are synced to your account.',
  blocked: 'Cloud sync is not available right now, so changes are saved on this device. If you run this site, publish the rules in firestore.rules.',
};

export function Settings() {
  const { user, busy, signIn, signOut } = useAuth();
  const { data, sync, isAdmin, setPreferences } = useUserData();
  const { quotes, feed, dataset } = useCatalog();
  const [theme, setTheme] = useTheme();
  const { preferences } = data;
  const toggle = (c: string) => setPreferences({ categories: preferences.categories.includes(c) ? preferences.categories.filter((x) => x !== c) : [...preferences.categories, c] });
  const state: Record<string, string> = {
    library: `${quotes.filter((q) => q.provider === 'library').length} thoughts, always available`,
    feed: feed === 'failed' ? 'Could not be loaded' : feed === 'loading' ? 'Loading…' : `${quotes.filter((q) => q.provider !== 'library' && q.provider !== 'dataset' && q.provider !== 'owner').length} thoughts so far`,
    dataset: dataset === 'ready' ? `${quotes.filter((q) => q.provider === 'dataset').length} thoughts loaded` : dataset === 'failed' ? 'Could not be reached' : 'Loads when you open Explore',
  };
  return (
    <>
      <PageHeader title="Settings" />
      <Section title="Account" hint={SYNC[sync]}>
        {user ? (
          <div className="flex flex-wrap items-center gap-4">
            <Avatar account={user} size={52} />
            <div className="min-w-0 flex-1"><p className="font-semibold">{user.name}</p><p className="truncate text-sm text-soft">{user.email}</p></div>
            {isAdmin && <Link to="/manage/" className="btn btn-quiet">Manage quotes</Link>}
            <button className="btn btn-quiet" onClick={() => void signOut()}>Sign out</button>
          </div>
        ) : (
          <><button className="btn btn-solid" disabled={busy} onClick={() => void signIn()}>{busy ? 'Signing in…' : 'Sign in with Google'}</button>
            <p className="mt-3 text-sm text-soft">What you have saved on this device moves into your account when you sign in.</p></>
        )}
      </Section>
      <Section title="Preferred categories" hint="The daily thought is chosen from these. Pick none to draw from everything.">
        <div className="space-y-5">
          {CATEGORY_GROUPS.map((g) => (
            <fieldset key={g.name}><legend className="mb-2 text-sm text-soft">{g.name}</legend>
              <div className="flex flex-wrap gap-2">{g.categories.map((c) => <button key={c} className="chip" aria-pressed={preferences.categories.includes(c)} onClick={() => toggle(c)}>{c}</button>)}</div>
            </fieldset>
          ))}
        </div>
      </Section>
      <Section title="Choosing and copying">
        <div className="space-y-6">
          <label className="flex items-start gap-3">
            <input type="checkbox" className="mt-1 size-5 accent-gold" checked={preferences.verifiedOnly} onChange={(e) => setPreferences({ verifiedOnly: e.target.checked })} />
            <span>Only show verified quotes on the home page<span className="block text-sm text-soft">Turn this off to mix in unconfirmed and AI-generated thoughts, always labelled.</span></span>
          </label>
          <label className="block max-w-sm text-sm text-soft">Copy icon on cards copies
            <select className="field mt-1" value={preferences.copyStyle} onChange={(e) => setPreferences({ copyStyle: e.target.value as CopyStyle })}>
              <option value="author">Quote and author</option><option value="quote">Quote only</option>
            </select>
          </label>
          <label className="block max-w-sm text-sm text-soft">Time zone for the daily change
            <select className="field mt-1" value={preferences.timeZone ?? ''} onChange={(e) => setPreferences({ timeZone: e.target.value || null })}>
              <option value="">Follow this device ({deviceTimeZone().replaceAll('_', ' ')})</option>{ZONES.map((z) => <option key={z} value={z}>{z.replaceAll('_', ' ')}</option>)}
            </select>
          </label>
        </div>
      </Section>
      <Section title="Appearance">
        <div className="flex gap-2" role="group" aria-label="Theme">
          {(['light', 'dark', 'system'] as Theme[]).map((t) => <button key={t} className="chip" aria-pressed={theme === t} onClick={() => setTheme(t)}>{t === 'system' ? 'Match device' : t === 'dark' ? 'Dark' : 'Light'}</button>)}
        </div>
      </Section>
      <Section id="sources" title="Where quotes come from" hint="Every thought carries one of these labels.">
        <dl className="space-y-3">
          {(Object.keys(ATTRIBUTION) as Attribution[]).map((k) => <div key={k} className="sm:grid sm:grid-cols-[8.5rem_1fr]"><dt><AttributionBadge kind={k} /></dt><dd className="text-[0.9375rem]">{ATTRIBUTION[k].explain}</dd></div>)}
        </dl>
        <ul className="mt-8 space-y-5">
          {PROVIDERS.map((p) => (
            <li key={p.id} className="border-t border-line pt-4">
              <a href={p.homepage} target="_blank" rel="noreferrer" className="link">{p.name}</a> <span className="text-sm text-soft">{state[p.id]}</span>
              <p className="mt-1 text-[0.9375rem]">{p.note}</p>
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
