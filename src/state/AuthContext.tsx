import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { load, save } from '../lib/storage.ts';
import { useToast } from './ToastContext.tsx';

export interface Account { uid: string; name: string; email: string; photo: string | null }
interface AuthValue {
  user: Account | null;
  /** A remembered session is being restored; not yet known whether it is still valid. */
  restoring: boolean;
  /** The Google window is open. */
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
  const [restoring, setRestoring] = useState(() => load('session', false));
  const [busy, setBusy] = useState(false);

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
          setRestoring(false);
        });
        if (import.meta.env.PROD) void m.startAnalytics().catch(() => undefined);
      } catch {
        if (!cancelled) setRestoring(false);
      }
    };
    // Loaded before the click, so the Google window opens directly and is not blocked as a pop-up.
    void start();
    return () => { cancelled = true; stop?.(); };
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

  const value = useMemo(() => ({ user, restoring, busy, signIn, signOut }), [user, restoring, busy, signIn, signOut]);
  return <AuthContext value={value}>{children}</AuthContext>;
}
