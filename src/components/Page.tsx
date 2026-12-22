import type { ReactNode } from 'react';

export function PageHeader({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <header className="mt-6 mb-8 max-w-2xl sm:mt-10">
      <h1 className="quote text-4xl leading-tight sm:text-5xl">{title}</h1>
      {children && <p className="mt-3 text-[1.0625rem] leading-relaxed text-soft">{children}</p>}
    </header>
  );
}

export function Empty({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-line px-6 py-14 text-center">
      <h2 className="quote text-2xl">{title}</h2>
      <p className="mx-auto mt-2 max-w-md text-soft">{children}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function Loading({ label }: { label: string }) {
  return <p role="status" className="py-14 text-center text-soft">{label}</p>;
}
