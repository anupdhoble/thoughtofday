import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { User } from 'firebase/auth';
import { load, save } from '../lib/storage.ts';
import { useToast } from './ToastContext.tsx';

export interface Account { uid: string; name: string; email: string; photo: string | null }
export type EmailMode = 'signin' | 'create' | 'reset';
export interface EmailInput { name: string; email: string; password: string }
const toAccount = (u: User): Account => ({ uid: u.uid, name: u.displayName || u.email || 'Reader', email: u.email ?? '', photo: u.photoURL });

interface AuthValue {
  user: Account | null;
  /** A remembered session is being restored; not yet known whether it is still valid. */
  restoring: boolean;
  /** A sign-in is in progress. */
  busy: boolean;
  signIn(): Promise<void>;
  /** Signs in, creates an account or sends a reset email. Resolves to an error message, or null. */
  withEmail(mode: EmailMode, input: EmailInput): Promise<string | null>;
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
      return 'Could not connect. Check your connection and try again.';
    case 'auth/unauthorized-domain':
      return 'This web address is not on the Firebase authorised domains list yet.';
    case 'auth/operation-not-allowed':
      return 'This way of signing in is not switched on in the Firebase project.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'That email and password do not match. If you normally use Google, choose “Sign in with Google”.';
    case 'auth/email-already-in-use':
      return 'There is already an account for that email. Sign in instead, with Google if that is how you joined.';
    case 'auth/invalid-email':
      return 'That does not look like a complete email address.';
    case 'auth/weak-password':
    case 'auth/password-does-not-meet-requirements':
      return 'That password is too weak. Use at least 8 characters.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Wait a few minutes, or reset your password.';
    case 'auth/user-disabled':
      return 'This account has been disabled.';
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
          setUser(u && toAccount(u));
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

  const withEmail = useCallback(async (mode: EmailMode, { name, email, password }: EmailInput) => {
    setBusy(true);
    try {
      const m = await loadAuth();
      if (mode === 'reset') await m.sendReset(email);
      else if (mode === 'signin') await m.emailSignIn(email, password);
      // Firebase announces the new user before the name is saved, so pass it on again.
      else setUser(toAccount(await m.emailSignUp(name, email, password)));
      return null;
    } catch (error) {
      const code = (error as { code?: string }).code ?? '';
      // Do not reveal whether an address has an account.
      if (mode === 'reset' && code === 'auth/user-not-found') return null;
      return authMessage(code) ?? 'Please try again.';
    } finally {
      setBusy(false);
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await (await loadAuth()).endSession();
      toast('Signed out.');
    } catch {
      toast('Could not sign out. Please try again.', 'error');
    }
  }, [toast]);

  const value = useMemo(() => ({ user, restoring, busy, signIn, withEmail, signOut }), [user, restoring, busy, signIn, withEmail, signOut]);
  return <AuthContext value={value}>{children}</AuthContext>;
}
