import type { CSSProperties } from 'react';
import { palette, ridges, rng } from '../lib/cover.ts';
import { hash } from '../lib/text.ts';

export function coverStyle(date: string): CSSProperties {
  const { l, d } = palette(date);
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
        {ridges(random).map(([d, opacity]) => <path key={opacity} d={d} fill="var(--ridge)" opacity={opacity} />)}
      </svg>
    </div>
  );
}
