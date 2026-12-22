import type { CSSProperties } from 'react';
import { hash } from '../lib/text.ts';

/** Muted day / night palettes: sky top, sky low, sun, ridge. One is chosen per date. */
const PALETTES = [
  { l: ['#efe3c8', '#f5d9a8', '#d79a3a', '#4b4334'], d: ['#1d1b18', '#4a3a20', '#dcb05a', '#0e0d0b'] },
  { l: ['#dfe4d6', '#efe2bd', '#c99a3f', '#3b4638'], d: ['#171b18', '#34422f', '#d3b663', '#0b0e0b'] },
  { l: ['#eadcd3', '#f0cbae', '#c97b4a', '#4d3a34'], d: ['#1e1918', '#523327', '#dd9c68', '#100c0b'] },
  { l: ['#d9e1e4', '#efe0c4', '#cf9d4c', '#36424a'], d: ['#14191d', '#2d404b', '#d9bd7e', '#090c0f'] },
] as const;

function rng(seed: number): () => number {
  let s = seed || 1;
  return () => { s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x9e3779b9; return ((s ^ (s >>> 13)) >>> 0) / 2 ** 32; };
}

/** A smooth ridgeline across a 1200×600 frame. */
function ridge(random: () => number, base: number, height: number, steps: number): string {
  const xs = Array.from({ length: steps + 1 }, (_, i) => (i * 1200) / steps);
  const ys = xs.map(() => base - random() * height);
  let d = `M0 600V${ys[0]!.toFixed(0)}`;
  for (let i = 1; i < xs.length; i++) {
    const mid = (xs[i - 1]! + xs[i]!) / 2;
    d += `C${mid} ${ys[i - 1]!.toFixed(0)} ${mid} ${ys[i]!.toFixed(0)} ${xs[i]} ${ys[i]!.toFixed(0)}`;
  }
  return `${d}V600Z`;
}

export function coverStyle(date: string): CSSProperties {
  const { l, d } = PALETTES[hash(date) % PALETTES.length]!;
  const [names, vars] = [['top', 'low', 'sun', 'ridge'], {} as Record<string, string>];
  names.forEach((n, i) => { vars[`--l-${n}`] = l[i]!; vars[`--d-${n}`] = d[i]!; });
  return vars as CSSProperties;
}

/** A landscape drawn from the date: a new horizon every morning, the same one all day. */
export function CoverArt({ date }: { date: string }) {
  const random = rng(hash(`art${date}`));
  const rise = random();
  const frame = { viewBox: '0 0 1200 600', preserveAspectRatio: 'xMaxYMax slice', className: 'absolute inset-0 h-full w-full' };
  return (
    <div aria-hidden className="absolute inset-0 bg-[linear-gradient(var(--sky-top),var(--sky-low)_85%)]">
      {/* Placed apart from the ridges so it always sits in the space the text leaves free. */}
      <div className="absolute right-6 bottom-37 size-20 rounded-full bg-(--sun) shadow-[0_0_90px_40px_color-mix(in_oklab,var(--sun)_30%,transparent)] sm:right-[5%] sm:bottom-(--rise) sm:size-32"
        style={{ '--rise': `${36 + rise * 14}%` } as CSSProperties} />
      <svg {...frame}>
        <path d={ridge(random, 470, 110, 5)} fill="var(--ridge)" opacity="0.16" />
        <path d={ridge(random, 520, 90, 6)} fill="var(--ridge)" opacity="0.32" />
        <path d={ridge(random, 575, 70, 7)} fill="var(--ridge)" opacity="0.88" />
      </svg>
    </div>
  );
}
