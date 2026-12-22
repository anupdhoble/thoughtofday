import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import { Check, TriangleAlert } from 'lucide-react';

type Tone = 'ok' | 'error';
const ToastContext = createContext<(message: string, tone?: Tone) => void>(() => undefined);
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string; tone: Tone; key: number } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((message: string, tone: Tone = 'ok') => {
    clearTimeout(timer.current);
    setToast({ message, tone, key: Date.now() });
    timer.current = setTimeout(() => setToast(null), tone === 'ok' ? 2600 : 6000);
  }, []);
  return (
    <ToastContext value={show}>
      {children}
      <div role="status" aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-24 z-50 flex justify-center px-4 md:bottom-8">
        {toast && (
          <p key={toast.key} className="toast flex items-center gap-2.5 rounded-full bg-ink px-5 py-3 text-sm font-medium text-paper shadow-lg">
            {toast.tone === 'ok' ? <Check size={16} className="text-gold-bright" aria-hidden /> : <TriangleAlert size={16} className="shrink-0 text-gold-bright" aria-hidden />}
            {toast.message}
          </p>
        )}
      </div>
    </ToastContext>
  );
}
