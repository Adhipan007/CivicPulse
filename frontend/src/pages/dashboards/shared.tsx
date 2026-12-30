import type { ReactNode } from 'react';
import type { Complaint } from '../../types';

export function Hero({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <header className="animate-rise relative overflow-hidden rounded-3xl bg-gradient-to-br from-[var(--rail)] to-[var(--strong)] px-7 py-8 text-white">
      <span aria-hidden="true" className="animate-float absolute -top-8 right-16 h-32 w-32 rounded-full bg-white/10" />
      <span aria-hidden="true" className="animate-float-slow absolute -bottom-10 right-4 h-28 w-28 rotate-12 rounded-3xl bg-[var(--accent)]" />
      <span aria-hidden="true" className="animate-float absolute bottom-5 right-44 h-10 w-10 rounded-xl bg-white/20" />
      <div className="relative flex flex-col items-start gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight text-white">{title}</h1>
        <p className="max-w-xl text-sm text-white/85">{text}</p>
        {children}
      </div>
    </header>
  );
}

export function Panel({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="animate-rise flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="card-title">{title}</h2>
        {hint && <p className="card-meta">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

export function IssueList({ issues, empty, onOpen }: { issues: Complaint[]; empty: string; onOpen: (id: string) => void }) {
  if (issues.length === 0) return <p className="card-meta">{empty}</p>;
  return (
    <ul className="m-0 flex list-none flex-col gap-2 p-0">
      {issues.map((c) => (
        <li key={c.id}>
          <button type="button" onClick={() => onOpen(c.id)}
            className="flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left transition hover:-translate-y-0.5 hover:border-[var(--accent)] hover:shadow-md">
            <span className="min-w-0">
              <span className="block truncate text-sm font-bold text-slate-800">{c.title}</span>
              <span className="card-meta">{c.reference} · {c.ward.split(' · ')[0]} · {c.assignedTo || 'Unassigned'}</span>
            </span>
            <span className="shrink-0 rounded-full bg-[var(--page)] px-3 py-1 text-xs font-bold text-[var(--strong)]">{c.status}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
