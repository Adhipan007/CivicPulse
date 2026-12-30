import { useCallback, useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Plus, Search, X } from 'lucide-react';
import { civicApi } from '../../api/services';
import { validateEmail, validatePassword } from '../../utils/validation';

export const NOT_CONNECTED = 'Backend not connected. Nothing was saved.';
const api = civicApi as unknown as { isMock: boolean };

/** Without a backend, shows the app's existing records; with one, loads from the API. */
export function useRecords<T>(load: () => Promise<unknown>, local: T[]) {
  const [remote, setRemote] = useState<T[]>([]);
  const [error, setError] = useState('');
  const reload = useCallback(() => {
    if (api.isMock) return;
    load()
      .then((data) => {
        if (!Array.isArray(data)) throw new Error('Unexpected response');
        setRemote(data as T[]);
        setError('');
      })
      .catch(() => setError('Could not load records from the backend.'));
  }, [load]);
  useEffect(reload, [reload]);
  return { records: api.isMock ? local : remote, error, reload };
}

/** Sends a change through the API layer. Returns '' only after the backend accepts it. */
export async function send(request: () => Promise<unknown>): Promise<string> {
  if (api.isMock) return NOT_CONNECTED;
  try {
    await request();
    return '';
  } catch (err) {
    const { status, message } = err as { status?: number; message: string };
    return status && status < 500 ? message : NOT_CONNECTED;
  }
}

export interface Field {
  name: string;
  label: string;
  type?: 'text' | 'email' | 'tel' | 'password' | 'number' | 'select' | 'checks';
  options?: (values: Values) => { value: string; label: string }[];
  /** Fields to clear when this one changes. */
  resets?: string[];
  /** Extra rule, such as a duplicate check. */
  check?: (value: string, values: Values) => string;
}
export type Values = Record<string, string>;

const list = (v: string) => (v ? v.split('|') : []);
export const splitChecks = list;

function problem(field: Field, values: Values): string {
  const value = (values[field.name] ?? '').trim();
  if (!value) return `${field.label} is required.`;
  if (field.type === 'email' && validateEmail(value)) return validateEmail(value);
  if (field.type === 'password' && validatePassword(values[field.name])) return validatePassword(values[field.name]);
  if (field.type === 'tel' && !/^\+?[\d\s-]{7,15}$/.test(value)) return 'Enter a valid phone number.';
  if (field.type === 'number' && !(Number.isInteger(Number(value)) && Number(value) > 0)) return 'Enter a whole number above zero.';
  return field.check?.(value, values) ?? '';
}

export function FormModal({ title, fields, initial = {}, onSubmit, onClose }: {
  title: string; fields: Field[]; initial?: Values;
  onSubmit: (values: Values) => Promise<string>; onClose: () => void;
}) {
  const [values, setValues] = useState<Values>(initial);
  const [errors, setErrors] = useState<Values>({});
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (field: Field, value: string) => {
    setMessage('');
    setErrors((e) => ({ ...e, [field.name]: '' }));
    setValues((v) => ({ ...v, ...Object.fromEntries((field.resets ?? []).map((n) => [n, ''])), [field.name]: value }));
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const found = Object.fromEntries(fields.map((f) => [f.name, problem(f, values)]).filter(([, m]) => m));
    setErrors(found);
    if (Object.keys(found).length) return;
    setBusy(true);
    const failure = await onSubmit(values);
    setBusy(false);
    if (failure) setMessage(failure);
    else onClose();
  };

  return (
    <div className="overlay-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2 className="card-title">{title}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close"><X size={16} /></button>
        </div>
        <form className="modal-body" onSubmit={submit} noValidate>
          {fields.map((f, i) => (
            <div key={f.name} className="field">
              {f.type === 'checks' ? (
                <fieldset className="m-0 flex flex-wrap gap-x-4 gap-y-2 border-0 p-0">
                  <legend className="field-label mb-2 p-0">{f.label}</legend>
                  {f.options?.(values).map((o) => {
                    const chosen = list(values[f.name]);
                    return (
                      <label key={o.value} className="checkbox-wrap">
                        <input type="checkbox" checked={chosen.includes(o.value)}
                          onChange={(e) => set(f, (e.target.checked ? [...chosen, o.value] : chosen.filter((x) => x !== o.value)).join('|'))} />
                        <span>{o.label}</span>
                      </label>
                    );
                  })}
                </fieldset>
              ) : (
                <>
                  <label className="field-label" htmlFor={`f-${f.name}`}>{f.label}</label>
                  {f.type === 'select' ? (
                    <select id={`f-${f.name}`} autoFocus={i === 0} className="input-underline select-underline" value={values[f.name] ?? ''} onChange={(e) => set(f, e.target.value)}>
                      <option value="">Choose…</option>
                      {f.options?.(values).map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                  ) : (
                    <input id={`f-${f.name}`} autoFocus={i === 0} type={f.type ?? 'text'} min={f.type === 'number' ? 1 : undefined}
                      autoComplete={f.type === 'password' ? 'new-password' : 'off'}
                      className={`input-underline ${errors[f.name] ? 'has-error' : ''}`}
                      value={values[f.name] ?? ''} onChange={(e) => set(f, e.target.value)} />
                  )}
                </>
              )}
              {errors[f.name] && <span className="field-error" role="alert">{errors[f.name]}</span>}
            </div>
          ))}
          {message && <p className="field-error" role="alert">{message}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

export interface Column<T> { header: string; cell: (row: T) => ReactNode }

export function ListPage<T extends { id: string }>({ title, subtitle, rows, columns, text, error, actions, filter, children }: {
  title: string; subtitle: string; rows: T[]; columns: Column<T>[];
  /** Searchable text for a row. */
  text: (row: T) => string; error?: string;
  actions?: { label: string; onClick: () => void }[]; filter?: ReactNode; children?: ReactNode;
}) {
  const [query, setQuery] = useState('');
  const shown = rows.filter((r) => text(r).toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <>
      <div className="page-header">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="page-subtitle">{subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {actions?.map((a) => (
            <button key={a.label} type="button" className="btn-primary" onClick={a.onClick}><Plus size={15} /> {a.label}</button>
          ))}
        </div>
      </div>
      <section className="bento-card">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex min-w-[200px] flex-1 items-center gap-2">
            <Search size={15} aria-hidden="true" />
            <input className="input-underline" type="search" aria-label={`Search ${title}`} placeholder={`Search ${title.toLowerCase()}…`} value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
          {filter}
        </div>
        {error && <p className="field-error" role="alert">{error}</p>}
        {shown.length === 0 ? (
          <p className="card-meta">{rows.length ? 'Nothing matches your search.' : 'No records yet.'}</p>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr>{columns.map((c) => <th key={c.header}>{c.header}</th>)}</tr></thead>
              <tbody>
                {shown.map((row) => (
                  <tr key={row.id} style={{ cursor: 'default' }}>{columns.map((c) => <td key={c.header}>{c.cell(row)}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      {children}
    </>
  );
}
