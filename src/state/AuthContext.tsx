import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { load, save } from '../lib/storage.ts';
import { useToast } from './ToastContext.tsx';

export interface Account { uid: string; name: string; email: string; photo: string | null }
interface AuthValue {
  user: Account | null;
  /** True while a remembered session is being restored or the Google window is open. */
  busy: boolean;
  signIn(): Promise<void>;
  signOut(): Promise<void>;
}

const AuthContext = createContext<AuthValue | null>(null);
export const useAuth = () => useContext(AuthContext)!;

const loadAuth = () => import('../lib/firebaseAuth.ts');

export function authMessage(code: string): string | null {
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return null; // they changed their mind; not an error
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google window. Allow pop-ups for this site and try again.';
    case 'auth/network-request-failed':
      return 'Could not reach Google. Check your connection and try again.';
    case 'auth/unauthorized-domain':
      return 'This web address is not on the Firebase authorised domains list yet.';
    case 'auth/operation-not-allowed':
      return 'Google sign-in is not switched on in the Firebase project.';
    default:
      return `Sign-in did not complete${code ? ` (${code})` : ''}. Please try again.`;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [user, setUser] = useState<Account | null>(null);
  const [busy, setBusy] = useState(() => load('session', false));

  useEffect(() => {
    let stop: (() => void) | undefined;
    let cancelled = false;
    const start = async () => {
      try {
        const m = await loadAuth();
        if (cancelled) return;
        stop = m.watchUser((u) => {
          save('session', !!u);
          setUser(u && { uid: u.uid, name: u.displayName ?? u.email ?? 'Reader', email: u.email ?? '', photo: u.photoURL });
          setBusy(false);
        });
        if (import.meta.env.PROD) void m.startAnalytics().catch(() => undefined);
      } catch {
        setBusy(false); // offline: the app carries on as a guest
      }
    };
    // Restore a known session at once. Otherwise preload once the page has settled, so the
    // Google window later opens directly from the click and is not blocked as a pop-up.
    const timer = setTimeout(start, load('session', false) ? 0 : 1500);
    return () => { cancelled = true; clearTimeout(timer); stop?.(); };
  }, []);

  const signIn = useCallback(async () => {
    setBusy(true);
    try {
      await (await loadAuth()).googleSignIn();
    } catch (error) {
      const message = authMessage((error as { code?: string }).code ?? '');
      if (message) toast(message, 'error');
    } finally {
      setBusy(false);
    }
  }, [toast]);

  const signOut = useCallback(async () => {
    try {
      await (await loadAuth()).googleSignOut();
      toast('Signed out.');
    } catch {
      toast('Could not sign out. Please try again.', 'error');
    }
  }, [toast]);

  const value = useMemo(() => ({ user, busy, signIn, signOut }), [user, busy, signIn, signOut]);
  return <AuthContext value={value}>{children}</AuthContext>;
}
