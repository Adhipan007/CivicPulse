import { useState } from 'react';
import { X, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';

export function ReassignModal({ open, onClose, overdueCount }) {
  const { users, activeOrgId } = useAuth();
  const { reassignAllOverdue } = useData();

  const officers = users.filter((u) => u.orgId === activeOrgId && u.role === 'Field Officer');
  const [officerName, setOfficerName] = useState(officers[0]?.name || '');
  const [note, setNote] = useState('Escalated SLA breach — priority crew dispatch');

  if (!open) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    reassignAllOverdue(officerName || officers[0]?.name, note);
    onClose();
  };

  return (
    <div className="overlay-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-labelledby="reassign-title">
      <div className="modal-panel" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div>
            <h2 id="reassign-title" style={{ fontSize: 17, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Users size={18} color="#DC2626" /> Reassign all overdue requests
            </h2>
            <p className="card-meta">{overdueCount} breached SLA case{overdueCount === 1 ? '' : 's'} will be reassigned with an audit record.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="modal-body">
          <div className="field">
            <label className="field-label" htmlFor="reassign-officer">Assign to response lead</label>
            <select id="reassign-officer" className="input-underline select-underline" value={officerName || officers[0]?.name || ''} onChange={(e) => setOfficerName(e.target.value)}>
              {officers.map((o) => (
                <option key={o.id} value={o.name}>{o.name} · {o.role}</option>
              ))}
            </select>
          </div>
          <div className="field">
            <label className="field-label" htmlFor="reassign-note">Escalation note (logged in Audit Log)</label>
            <input id="reassign-note" className="input-underline" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>
          <div className="modal-footer" style={{ margin: '6px -22px -20px' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>Cancel</button>
            <button type="submit" className="btn-danger" disabled={overdueCount === 0}>Reassign {overdueCount}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
