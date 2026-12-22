import { useCallback, useEffect, useState } from 'react';
import { load, save } from '../lib/storage.ts';

export type Theme = 'light' | 'dark' | 'system';
const CHANGE = 'dt-theme';

function apply(theme: Theme): void {
  const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', dark);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#171613' : '#f4efe4');
}

export function useTheme(): [Theme, (t: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(() => load<Theme>('theme', 'system'));
  useEffect(() => {
    apply(theme);
    const media = matchMedia('(prefers-color-scheme: dark)');
    const onMedia = () => apply(theme);
    const onChange = () => setTheme(load<Theme>('theme', 'system'));
    media.addEventListener('change', onMedia);
    window.addEventListener(CHANGE, onChange);
    return () => { media.removeEventListener('change', onMedia); window.removeEventListener(CHANGE, onChange); };
  }, [theme]);
  const update = useCallback((t: Theme) => { save('theme', t); setTheme(t); window.dispatchEvent(new Event(CHANGE)); }, []);
  return [theme, update];
}
