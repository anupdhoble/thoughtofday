import { useEffect, useRef, useState } from 'react';
import { Check, Copy, Heart } from 'lucide-react';
import { copyText } from '../lib/clipboard.ts';
import { statusText } from '../lib/text.ts';
import { useToast } from '../state/ToastContext.tsx';
import { useUserData } from '../state/UserDataContext.tsx';
import type { CopyStyle, Quote } from '../types.ts';

export function useCopyQuote() {
  const toast = useToast();
  const { data, recordCopied } = useUserData();
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const copy = async (quote: Quote, style: CopyStyle = data.preferences.copyStyle) => {
    if (!(await copyText(statusText(quote, style)))) {
      toast('Your browser blocked copying. Select the text and copy it by hand.', 'error');
      return;
    }
    toast('Copied. Ready for your Teams status.');
    recordCopied(quote);
    setCopied(quote.id);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), 1800);
  };
  return { copy, copied };
}

export function FavoriteButton({ quote, className = 'icon-btn', label = false }: { quote: Quote; className?: string; label?: boolean }) {
  const { isFavorite, toggleFavorite } = useUserData();
  const saved = isFavorite(quote.id);
  return (
    <button className={className} aria-pressed={saved} aria-label={saved ? 'Remove from favorites' : 'Save to favorites'} onClick={() => toggleFavorite(quote)}>
      <Heart size={18} className={saved ? 'fill-gold text-gold' : ''} aria-hidden />
      {label && (saved ? 'Saved' : 'Save')}
    </button>
  );
}

export function CopyButton({ quote }: { quote: Quote }) {
  const { copy, copied } = useCopyQuote();
  const done = copied === quote.id;
  return (
    <button className="icon-btn" aria-label="Copy for Teams" title="Copy for Teams" onClick={() => void copy(quote)}>
      {done ? <Check size={18} className="text-gold" aria-hidden /> : <Copy size={18} aria-hidden />}
    </button>
  );
}
