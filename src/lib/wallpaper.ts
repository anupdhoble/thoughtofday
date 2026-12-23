import type { Quote } from '../types.ts';
import { palette, ridges, rng } from './cover.ts';
import { creditLine, hash } from './text.ts';

export type Tone = 'light' | 'dark';
const INK: Record<Tone, string> = { light: '#24211c', dark: '#f1eadc' };
/** Signed quietly in the corner of every wallpaper. */
export const SIGNATURE = { name: 'Anup Dhoble', url: 'anupdhoble.github.io/thoughtofday' };
const SERIF = '"Newsreader Variable", Georgia, serif';
const SANS = '"Instrument Sans Variable", system-ui, sans-serif';

/** Real pixels of this screen, capped at 4K. */
export function screenSize(): { width: number; height: number } {
  const ratio = window.devicePixelRatio || 1;
  const [w, h] = [screen.width * ratio, screen.height * ratio];
  const scale = Math.min(1, 3840 / Math.max(w, h));
  return { width: Math.round(w * scale), height: Math.round(h * scale) };
}

export const loadFonts = (): Promise<unknown> =>
  Promise.allSettled([document.fonts.load(`400 40px ${SERIF}`), document.fonts.load(`italic 400 40px ${SERIF}`), document.fonts.load(`600 40px ${SANS}`)]);

export function wrap(text: string, width: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && measure(next) > width) { lines.push(line); line = word; } else line = next;
  }
  return line ? [...lines, line] : lines;
}

/** `note` is shown beside the author when the credit has not been checked. */
export function drawWallpaper(canvas: HTMLCanvasElement, quote: Quote, seed: string, tone: Tone, note: string): void {
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext('2d')!;
  const [top, low, sun, ridge] = palette(seed)[tone === 'light' ? 'l' : 'd'];
  const random = rng(hash(`art${seed}`));
  const rise = random();
  const wide = w >= h;
  const unit = Math.min(w, h);

  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.85);
  sky.addColorStop(0, top);
  sky.addColorStop(1, low);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // Away from the words: low on the left when wide, low on the right when tall.
  const [x, y, r] = [w * (wide ? 0.19 : 0.76), h * (0.66 - rise * 0.06), unit * 0.065];
  const glow = ctx.createRadialGradient(x, y, r, x, y, r * 3);
  glow.addColorStop(0, `${sun}4d`);
  glow.addColorStop(1, `${sun}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();

  const scale = Math.max(w / 1200, h / 600);
  ctx.save();
  ctx.translate(w - 1200 * scale, h - 600 * scale);
  ctx.scale(scale, scale);
  ctx.fillStyle = ridge;
  for (const [path, opacity] of ridges(random)) { ctx.globalAlpha = opacity; ctx.fill(new Path2D(path)); }
  ctx.restore();

  // Desktop icons usually sit on the left, so a wide wallpaper keeps that side free.
  const left = w * (wide ? 0.34 : 0.09);
  const room = w * (wide ? 0.58 : 0.82);
  let size = unit * (wide ? 0.085 : 0.095);
  let lines: string[];
  for (;;) {
    ctx.font = `400 ${size}px ${SERIF}`;
    lines = wrap(quote.text, room, (s) => ctx.measureText(s).width);
    if (lines.length * size * 1.16 <= h * 0.36 || size < unit * 0.03) break;
    size *= 0.94;
  }
  const small = unit * (wide ? 0.026 : 0.038);
  const block = lines.length * size * 1.16 + small * 2.6;
  let baseline = h * (wide ? 0.36 : 0.4) - block / 2 + size * 0.85;
  ctx.fillStyle = INK[tone];
  for (const line of lines) { ctx.fillText(line, left, baseline); baseline += size * 1.16; }
  baseline += small * 0.7;
  ctx.font = `600 ${small}px ${SANS}`;
  ctx.fillText(creditLine(quote), left, baseline);
  const detail = [quote.work, note].filter(Boolean).join(', ');
  if (detail) {
    ctx.font = `italic 400 ${small}px ${SERIF}`;
    ctx.fillText(detail, left, baseline + small * 1.5, room);
  }
  drawSignature(ctx, w, h);
}

/** Two plain white lines, clear of the Windows taskbar or a phone's dock. */
function drawSignature(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const wide = w >= h;
  const size = Math.min(w, h) * (wide ? 0.021 : 0.036);
  const x = wide ? w * 0.97 : w / 2;
  const y = h * (wide ? 0.925 : 0.87);
  ctx.save();
  ctx.textAlign = wide ? 'right' : 'center';
  ctx.fillStyle = '#ffffff';
  // A faint shadow keeps white readable where a light wallpaper's hills are pale.
  ctx.shadowColor = 'rgb(30 24 14 / 0.55)';
  ctx.shadowBlur = size * 0.5;
  ctx.font = `600 ${size}px ${SANS}`;
  ctx.fillText(SIGNATURE.name, x, y - size * 0.95);
  ctx.font = `400 ${size * 0.66}px ${SANS}`;
  ctx.fillText(SIGNATURE.url, x, y);
  ctx.restore();
}

const toBlob = (canvas: HTMLCanvasElement, type: string): Promise<Blob> =>
  new Promise((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('no image'))), type, 0.93));

export interface Sheet { quote: Quote; seed: string; note: string }

export async function makeImage({ quote, seed, note }: Sheet, tone: Tone): Promise<Blob> {
  await loadFonts();
  const canvas = Object.assign(document.createElement('canvas'), screenSize());
  drawWallpaper(canvas, quote, seed, tone, note);
  return toBlob(canvas, 'image/png');
}

/** A zip of numbered JPEGs. One canvas is reused, so 30 large images do not fill the memory. */
export async function makePack(sheets: Sheet[], tone: Tone, progress: (done: number) => void): Promise<Blob> {
  const { zipSync } = await import('fflate');
  await loadFonts();
  const canvas = Object.assign(document.createElement('canvas'), screenSize());
  const files: Record<string, Uint8Array> = {};
  for (const [i, { quote, seed, note }] of sheets.entries()) {
    drawWallpaper(canvas, quote, seed, tone, note);
    files[`thought-${String(i + 1).padStart(2, '0')}.jpg`] = new Uint8Array(await (await toBlob(canvas, 'image/jpeg')).arrayBuffer());
    progress(i + 1);
  }
  return new Blob([zipSync(files, { level: 0 }) as Uint8Array<ArrayBuffer>], { type: 'application/zip' });
}

export function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
