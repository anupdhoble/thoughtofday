// Loaded on demand (see AuthContext), so the first paint never waits for Firebase.
import { getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider, browserLocalPersistence, connectAuthEmulator,
  createUserWithEmailAndPassword, getAuth, onAuthStateChanged, sendEmailVerification, sendPasswordResetEmail, setPersistence,
  signInWithCredential, signInWithEmailAndPassword, signInWithPopup, signOut, updateProfile, type User,
} from 'firebase/auth';
import { USE_EMULATORS, firebaseConfig } from '../config/firebase.ts';

const existing = getApps()[0];
export const app = existing ?? initializeApp(firebaseConfig);
export const auth = getAuth(app);
if (USE_EMULATORS && !existing) connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });

export const watchUser = (cb: (user: User | null) => void): (() => void) => onAuthStateChanged(auth, cb);

export async function googleSignIn(): Promise<void> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  await setPersistence(auth, browserLocalPersistence);
  if (import.meta.env.DEV && USE_EMULATORS) {
    // The local Auth emulator accepts unsigned identities, so tests need no Google window.
    const { emulatorUser } = window as { emulatorUser?: object };
    const claims = JSON.stringify({ sub: 'dev', email: 'dev@example.com', name: 'Dev Reader', email_verified: true, ...emulatorUser });
    await signInWithCredential(auth, GoogleAuthProvider.credential(claims));
    return;
  }
  await signInWithPopup(auth, provider);
}

export async function emailSignIn(email: string, password: string): Promise<void> {
  await setPersistence(auth, browserLocalPersistence);
  await signInWithEmailAndPassword(auth, email, password);
}

export async function emailSignUp(name: string, email: string, password: string): Promise<User> {
  await setPersistence(auth, browserLocalPersistence);
  const { user } = await createUserWithEmailAndPassword(auth, email, password);
  // The account exists from here on, so a failure below must not look like a failed sign-up.
  await updateProfile(user, { displayName: name }).catch(() => undefined);
  void sendEmailVerification(user).catch(() => undefined);
  return user;
}

export const sendReset = (email: string): Promise<void> => sendPasswordResetEmail(auth, email);

export const endSession = (): Promise<void> => signOut(auth);

export async function startAnalytics(): Promise<void> {
  if (!('measurementId' in firebaseConfig) || USE_EMULATORS) return;
  const { getAnalytics, isSupported } = await import('firebase/analytics');
  if (await isSupported()) getAnalytics(app);
}
