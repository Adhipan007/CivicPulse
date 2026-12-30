import type { ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';

export interface Row { label: string; value: number | string }

/** A dashboard card in the role's colour. Shows the empty text when there is nothing to count. */
export function Card({ title, icon: Icon, value, rows = [], empty }: {
  title: string; icon: LucideIcon; value?: number; rows?: Row[]; empty: string;
}) {
  const nothing = !value && rows.length === 0;
  return (
    <article className="animate-rise flex flex-col gap-2 rounded-2xl border-t-4 border-[var(--accent)] bg-white p-4 shadow-sm">
      <div className="flex items-center justify-between gap-2">
        <h2 className="card-title">{title}</h2>
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--page)] text-[var(--strong)]"><Icon size={17} aria-hidden="true" /></span>
      </div>
      {nothing ? <p className="card-meta">{empty}</p> : (
        <>
          {value !== undefined && <strong className="text-3xl font-extrabold text-[var(--rail)]">{value}</strong>}
          {rows.length > 0 && (
            <ul className="m-0 flex list-none flex-col gap-1 p-0">
              {rows.map((r, i) => (
                <li key={`${r.label}-${i}`} className="flex justify-between gap-3 text-xs">
                  <span className="min-w-0 truncate text-slate-600">{r.label}</span><strong className="shrink-0">{r.value}</strong>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </article>
  );
}

export const Cards = ({ children }: { children: ReactNode }) => (
  <section aria-label="Summary" className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 xl:grid-cols-4">{children}</section>
);
