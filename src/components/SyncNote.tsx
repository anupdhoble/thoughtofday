import { useAuth } from '../state/AuthContext.tsx';
import { useUserData } from '../state/UserDataContext.tsx';

export function SyncNote() {
  const { user, busy, signIn } = useAuth();
  const { sync } = useUserData();
  if (sync === 'blocked')
    return <p className="mb-6 rounded-xl bg-wash px-4 py-3 text-sm">You are signed in, but cloud sync is not available, so changes are being saved on this device only.</p>;
  if (user || busy) return null;
  return <p className="mb-6 text-sm text-soft">Saved on this device. <button className="link" onClick={() => void signIn()}>Sign in with Google</button> to keep it in sync everywhere.</p>;
}
