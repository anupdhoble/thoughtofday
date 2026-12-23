import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Download, Images } from 'lucide-react';
import { PageHeader } from '../components/Page.tsx';
import { dayNumber, upcoming } from '../lib/daily.ts';
import { download, drawWallpaper, loadFonts, makeImage, makePack, screenSize, type Sheet, type Tone } from '../lib/wallpaper.ts';
import { useCatalog } from '../state/CatalogContext.tsx';
import { useToast } from '../state/ToastContext.tsx';
import { useDaily, usePool } from '../state/useDaily.ts';
import { useUserData } from '../state/UserDataContext.tsx';
import type { Quote } from '../types.ts';

const DAYS = 30;
const sheet = (quote: Quote, seed: string): Sheet => ({ quote, seed, note: quote.attribution === 'uncertain' ? 'unconfirmed credit' : '' });

export function Wallpaper() {
  const [params] = useSearchParams();
  const id = params.get('id') ?? '';
  const { find } = useCatalog();
  const { data } = useUserData();
  const { today, daily } = useDaily();
  const pool = usePool();
  const toast = useToast();
  const quote = find(id) ?? data.favorites[id]?.quote ?? data.history[id]?.quote ?? data.personalQuotes[id]?.quote ?? daily;
  const [tone, setTone] = useState<Tone>(() => (document.documentElement.classList.contains('dark') ? 'dark' : 'light'));
  const [working, setWorking] = useState('');
  const canvas = useRef<HTMLCanvasElement>(null);
  const size = useMemo(screenSize, []);
  const one = useMemo(() => sheet(quote, today), [quote, today]);

  useEffect(() => {
    const draw = () => { if (canvas.current) drawWallpaper(canvas.current, one.quote, one.seed, tone, one.note); };
    draw();
    void loadFonts().then(draw);
  }, [one, tone]);

  const run = async (label: string, name: string, make: () => Promise<Blob>) => {
    setWorking(label);
    try {
      download(await make(), name);
      toast('Saved to your downloads.');
    } catch (error) {
      console.warn('Wallpaper', error);
      toast('The wallpaper could not be made in this browser.', 'error');
    } finally {
      setWorking('');
    }
  };
  const pack = () => {
    const sheets = upcoming(pool, today, daily, DAYS).map((q, i) => sheet(q, new Date((dayNumber(today) + i) * 86_400_000).toISOString().slice(0, 10)));
    return makePack(sheets, tone, (n) => setWorking(`Drawing ${n} of ${sheets.length}…`));
  };

  return (
    <>
      <PageHeader title="Wallpaper" />
      <canvas ref={canvas} role="img" aria-label={`Wallpaper preview: ${quote.text}`} width={1600} height={Math.round((1600 * size.height) / size.width)}
        className="mx-auto max-h-[70dvh] max-w-full rounded-2xl border border-line" />
      <div className="mt-6 flex flex-wrap items-center gap-2.5">
        <button className="btn btn-solid" disabled={!!working} onClick={() => void run('Drawing…', `thought-${today}.png`, () => makeImage(one, tone))}><Download size={17} aria-hidden /> Download this one</button>
        <button className="btn btn-quiet" disabled={!!working} onClick={() => void run('Drawing…', 'daily-thought-wallpapers.zip', pack)}><Images size={17} aria-hidden /> Download {DAYS} days</button>
        <div className="flex gap-2" role="group" aria-label="Wallpaper colours">
          {(['light', 'dark'] as Tone[]).map((t) => <button key={t} className="chip" aria-pressed={tone === t} onClick={() => setTone(t)}>{t === 'light' ? 'Light' : 'Dark'}</button>)}
        </div>
        <p role="status" className="text-sm text-soft">{working}</p>
      </div>
      <p className="mt-3 text-sm text-soft">Made for this screen, {size.width} × {size.height}. For a laptop wallpaper, open this page on the laptop.</p>

      <div className="mt-10 grid gap-x-12 gap-y-8 border-t border-line pt-8 md:grid-cols-2">
        <section>
          <h2 className="quote text-2xl">A new thought every day</h2>
          <ol className="mt-3 list-decimal space-y-2 pl-5">
            <li>Download {DAYS} days. Right-click the zip file and choose Extract All.</li>
            <li>Right-click the desktop and choose Personalize, then Background.</li>
            <li>Set the background to Slideshow, then browse to the extracted folder.</li>
            <li>Set it to change every 1 day, with shuffle off.</li>
          </ol>
          <p className="mt-3 text-sm text-soft">Windows moves to the next picture by itself, so it may differ from the thought on the home page. Come back for a new pack after {DAYS} days.</p>
        </section>
        <section>
          <h2 className="quote text-2xl">Just this one</h2>
          <p className="mt-3">Download it, then right-click the file and choose Set as desktop background.</p>
          <p className="mt-3 text-sm text-soft">If your company has locked the background, these options are greyed out. You can still have your browser open Daily Thought when it starts.</p>
        </section>
      </div>
    </>
  );
}
