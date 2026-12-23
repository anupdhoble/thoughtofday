import type { Quote } from '../types.ts';
import { palette, ridges, rng } from './cover.ts';
import { creditLine, hash } from './text.ts';

export type Tone = 'light' | 'dark';
export type Design = 'hills' | 'sea' | 'peaks' | 'arches' | 'plain';
export interface Style { design: Design; tone: Tone }
export const DESIGNS: { id: Design; name: string }[] = [
  { id: 'hills', name: 'Hills' }, { id: 'sea', name: 'Sea' }, { id: 'peaks', name: 'Peaks' }, { id: 'arches', name: 'Arches' }, { id: 'plain', name: 'Plain' },
];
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

function disc(ctx: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function glowingSun(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  const glow = ctx.createRadialGradient(x, y, r, x, y, r * 3);
  glow.addColorStop(0, `${color}4d`);
  glow.addColorStop(1, `${color}00`);
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = color;
  disc(ctx, x, y, r);
}

/** A mountain range between two heights, down to the bottom edge. */
function range(ctx: CanvasRenderingContext2D, random: () => number, w: number, h: number, high: number, deep: number, count: number): void {
  ctx.beginPath();
  ctx.moveTo(0, h);
  ctx.lineTo(0, h * (high + random() * (deep - high)));
  const step = w / count;
  for (let i = 0; i < count; i++) {
    ctx.lineTo(step * (i + 0.3 + random() * 0.3), h * (high + random() * (deep - high) * 0.45));
    ctx.lineTo(step * (i + 1), h * (deep - random() * (deep - high) * 0.25));
  }
  ctx.lineTo(w, h);
  ctx.fill();
}

/**
 * The picture without any words. Every design keeps the upper right calm for the thought and
 * ends in a darker area at the bottom, where the white signature goes.
 */
export function drawScene(canvas: HTMLCanvasElement, seed: string, { design, tone }: Style): void {
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext('2d')!;
  const [top, low, sun, ridge] = palette(seed)[tone === 'light' ? 'l' : 'd'];
  const random = rng(hash(`art${seed}`));
  const rise = random();
  const wide = w >= h;
  const unit = Math.min(w, h);
  ctx.globalAlpha = 1;

  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.85);
  sky.addColorStop(0, top);
  sky.addColorStop(1, design === 'plain' ? top : low);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  // The sun stays away from the words: on the left when wide, on the right when tall.
  const x = w * (wide ? 0.19 : 0.76);

  if (design === 'hills') {
    glowingSun(ctx, x, h * (0.66 - rise * 0.06), unit * 0.065, sun);
    const scale = Math.max(w / 1200, h / 600);
    ctx.save();
    ctx.translate(w - 1200 * scale, h - 600 * scale);
    ctx.scale(scale, scale);
    ctx.fillStyle = ridge;
    for (const [path, opacity] of ridges(random)) { ctx.globalAlpha = opacity; ctx.fill(new Path2D(path)); }
    ctx.restore();
  } else if (design === 'sea') {
    const horizon = h * 0.7;
    const r = unit * 0.13;
    glowingSun(ctx, x, horizon - r * (0.1 + rise * 0.4), r, sun);
    const water = ctx.createLinearGradient(0, horizon, 0, h);
    water.addColorStop(0, low);
    water.addColorStop(0.65, ridge);
    ctx.fillStyle = water;
    ctx.fillRect(0, horizon, w, h - horizon);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = ridge;
    ctx.fillRect(0, horizon, w, h - horizon);
    // Light on the water: strokes that narrow as they come closer.
    ctx.fillStyle = sun;
    for (let i = 0; i < (wide ? 7 : 4); i++) {
      const length = r * (1.9 - i * 0.2) * (0.75 + random() * 0.4);
      ctx.globalAlpha = 0.75 - i * 0.09;
      ctx.beginPath();
      ctx.roundRect(x - length / 2 + (random() - 0.5) * r * 0.4, horizon + h * (0.018 + i * 0.027), length, unit * 0.007, unit);
      ctx.fill();
    }
  } else if (design === 'peaks') {
    glowingSun(ctx, x, h * ((wide ? 0.56 : 0.64) - rise * 0.05), unit * 0.055, sun);
    ctx.fillStyle = ridge;
    ctx.globalAlpha = 0.2;
    range(ctx, random, w, h, 0.62, 0.78, wide ? 5 : 3);
    ctx.globalAlpha = 0.42;
    range(ctx, random, w, h, 0.7, 0.84, wide ? 6 : 3);
    ctx.globalAlpha = 0.92;
    range(ctx, random, w, h, 0.8, wide ? 0.86 : 0.83, wide ? 7 : 4);
  } else if (design === 'arches') {
    const floor = h * (wide ? 0.84 : 0.8);
    const cx = wide ? x : w / 2;
    const r = unit * (wide ? 0.2 : 0.3);
    [[ridge, 0.25], [ridge, 0.6], [sun, 0.55], [sun, 1]].forEach(([color, opacity], i) => {
      const size = r * (1 - i * 0.23);
      ctx.globalAlpha = opacity as number;
      ctx.fillStyle = color as string;
      ctx.beginPath();
      ctx.arc(cx, floor - size * 0.5, size, Math.PI, 0);
      ctx.lineTo(cx + size, floor);
      ctx.lineTo(cx - size, floor);
      ctx.fill();
    });
    ctx.globalAlpha = 1;
    ctx.fillStyle = ridge;
    ctx.fillRect(0, floor, w, h - floor);
  } else {
    const floor = h * (wide ? 0.84 : 0.8);
    ctx.fillStyle = ridge;
    ctx.fillRect(0, floor, w, h - floor);
    ctx.fillStyle = sun;
    ctx.fillRect(0, floor, w, Math.max(2, unit * 0.006));
  }
  ctx.globalAlpha = 1;
}

/** `note` is shown beside the author when the credit has not been checked. */
export function drawWallpaper(canvas: HTMLCanvasElement, quote: Quote, seed: string, style: Style, note: string): void {
  const { width: w, height: h } = canvas;
  const ctx = canvas.getContext('2d')!;
  const wide = w >= h;
  const unit = Math.min(w, h);
  drawScene(canvas, seed, style);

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
  ctx.fillStyle = INK[style.tone];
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

export async function makeImage({ quote, seed, note }: Sheet, style: Style): Promise<Blob> {
  await loadFonts();
  const canvas = Object.assign(document.createElement('canvas'), screenSize());
  drawWallpaper(canvas, quote, seed, style, note);
  return toBlob(canvas, 'image/png');
}

/** A zip of numbered JPEGs. One canvas is reused, so 30 large images do not fill the memory. */
export async function makePack(sheets: Sheet[], style: Style, progress: (done: number) => void): Promise<Blob> {
  const { zipSync } = await import('fflate');
  await loadFonts();
  const canvas = Object.assign(document.createElement('canvas'), screenSize());
  const files: Record<string, Uint8Array> = {};
  for (const [i, { quote, seed, note }] of sheets.entries()) {
    drawWallpaper(canvas, quote, seed, style, note);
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
