import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Plus, FileSpreadsheet, X } from 'lucide-react';
import { useData } from '../context/DataContext';
import { getDisplayStatus } from '../utils/workflow';
import { StatusPill } from './StatusPill';
import { useAuth } from '../context/AuthContext';
import { ROLE_NAV } from '../utils/access';

export function CommandPalette({ open, onClose, onNewRequest, onExport, canReport, canExport }) {
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const { complaints, setSelectedComplaintId } = useData();

  useEffect(() => {
    if (open) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const matchingNav = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (ROLE_NAV[user?.role] || [])
      .map((n) => ({ label: n.label, path: n.to }))
      .filter((n) => !q || n.label.toLowerCase().includes(q));
  }, [query, user?.role]);

  const matchingIssues = useMemo(() => {
    const q = query.trim().toLowerCase();
    return complaints
      .filter(
        (c) =>
          !q ||
          c.reference.toLowerCase().includes(q) ||
          c.title.toLowerCase().includes(q) ||
          c.category.toLowerCase().includes(q) ||
          c.ward.toLowerCase().includes(q)
      )
      .slice(0, 5);
  }, [complaints, query]);

  if (!open) return null;

  return (
    <div className="overlay-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Command palette">
      <div className="modal-panel" style={{ maxWidth: 560 }} onClick={(e) => e.stopPropagation()}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '14px 18px', borderBottom: '1px solid var(--border)' }}>
          <Search size={18} color="#667085" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search issues, reference IDs, wards, or jump to a page…"
            style={{ flex: 1, border: 'none', outline: 'none', fontSize: 14.5, background: 'transparent' }}
          />
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close command palette">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body" style={{ gap: 14, padding: '14px 16px' }}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {canReport && (
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: 12.5, padding: '7px 11px' }}
              onClick={() => {
                onClose();
                onNewRequest();
              }}
            >
              <Plus size={14} /> New request
            </button>
            )}
            {canExport && (
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: 12.5, padding: '7px 11px' }}
              onClick={() => {
                onClose();
                onExport();
              }}
            >
              <FileSpreadsheet size={14} /> Export CSV
            </button>
            )}
          </div>

          {matchingIssues.length > 0 && (
            <div>
              <p className="field-label" style={{ marginBottom: 6 }}>Matching Requests</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                {matchingIssues.map((c) => {
                  const ds = getDisplayStatus(c);
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedComplaintId(c.id);
                        onClose();
                      }}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 10,
                        padding: '8px 10px',
                        borderRadius: 9,
                        textAlign: 'left',
                      }}
                      className="btn-ghost"
                    >
                      <div style={{ minWidth: 0 }}>
                        <div style={{ fontWeight: 600, fontSize: 13, color: '#17202E', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <span className="mono" style={{ color: '#1E929E', marginRight: 6 }}>{c.reference}</span>
                          {c.title}
                        </div>
                      </div>
                      <StatusPill tone={ds.tone} label={ds.label} />
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {matchingNav.length > 0 && (
            <div>
              <p className="field-label" style={{ marginBottom: 6 }}>Navigate</p>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 4 }}>
                {matchingNav.map((item) => (
                  <button
                    key={item.path}
                    type="button"
                    className="btn-ghost"
                    style={{ justifyContent: 'space-between', padding: '8px 10px' }}
                    onClick={() => {
                      navigate(item.path);
                      onClose();
                    }}
                  >
                    <span>{item.label}</span>
                    <ArrowRight size={13} />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
