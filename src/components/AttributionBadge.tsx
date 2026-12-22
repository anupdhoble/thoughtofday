import { BadgeCheck, CircleHelp, PenLine, Sparkles, UserRound, type LucideIcon } from 'lucide-react';
import type { Attribution } from '../types.ts';

export const ATTRIBUTION: Record<Attribution, { label: string; icon: LucideIcon; explain: string }> = {
  verified: { label: 'Verified', icon: BadgeCheck, explain: 'The wording was matched word for word against the linked source.' },
  uncertain: { label: 'Unconfirmed', icon: CircleHelp, explain: 'A quote collection credits this author, but the original source has not been checked.' },
  paraphrase: { label: 'Paraphrase', icon: PenLine, explain: 'The idea is the author’s; the wording is not. Do not present it as a direct quote.' },
  ai: { label: 'AI-generated', icon: Sparkles, explain: 'Written by an AI model. No person said this.' },
  personal: { label: 'Yours', icon: UserRound, explain: 'You added this one yourself.' },
};

export function AttributionBadge({ kind }: { kind: Attribution }) {
  const { label, icon: Icon, explain } = ATTRIBUTION[kind];
  return (
    <span title={explain} className={`inline-flex items-center gap-1 text-[0.8125rem] whitespace-nowrap ${kind === 'verified' ? 'text-gold' : 'text-soft'}`}>
      <Icon size={14} aria-hidden />{label}
    </span>
  );
}
