import { useUserData } from '../state/UserDataContext.tsx';

export function SyncNote() {
  const { sync } = useUserData();
  if (sync !== 'blocked') return null;
  return <p className="mb-6 rounded-xl bg-wash px-4 py-3 text-sm">Cloud sync is not available, so changes are being saved on this device only.</p>;
}
