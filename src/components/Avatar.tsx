import { useState } from 'react';
import type { Account } from '../state/AuthContext.tsx';

export function Avatar({ account, size }: { account: Account; size: number }) {
  const [broken, setBroken] = useState(false);
  if (account.photo && !broken)
    return <img src={account.photo} alt="" width={size} height={size} referrerPolicy="no-referrer" className="rounded-full" onError={() => setBroken(true)} />;
  return (
    <span aria-hidden className="grid place-items-center rounded-full bg-gold font-semibold text-paper" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {account.name.slice(0, 1).toUpperCase()}
    </span>
  );
}
