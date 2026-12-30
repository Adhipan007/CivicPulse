import { useState } from 'react';
import { FileBadge2, Plus } from 'lucide-react';
import { useData } from '../context/DataContext';
import { StatusPill } from '../components/StatusPill';

export function PermitsPage() {
  const { permits, departments, wards, createPermit } = useData();
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [department, setDepartment] = useState(departments[0]?.name || '');
  const [ward, setWard] = useState(wards[0]?.name || '');
  const [validUntil, setValidUntil] = useState('2026-12-30');

  const toneFor = (st) => (st === 'Resolved' ? 'emerald' : st === 'In Review' ? 'amber' : 'teal');

  const handleCreate = (e) => {
    e.preventDefault();
    if (!title.trim()) return;
    createPermit({
      title: title.trim(),
      department: department || departments[0]?.name,
      ward: ward || wards[0]?.name,
      status: 'In Review',
      validUntil,
      owner: 'Vikram Nair',
      linkedIssue: 'CP-2026-0148',
    });
    setTitle('');
    setAdding(false);
  };

  return (
    <>
      <div className="page-header anim-enter">
        <div>
          <h1 className="page-title">Permits & Clearances</h1>
          <p className="page-subtitle">Field work orders, road cuts, and safety access authorizations</p>
        </div>
        <button type="button" className="btn-primary" onClick={() => setAdding((v) => !v)}>
          <Plus size={15} /> Issue permit
        </button>
      </div>

      {adding && (
        <form className="bento-card anim-enter" onSubmit={handleCreate}>
          <h2 className="card-title">New Work Clearance</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 14, alignItems: 'end' }}>
            <div className="field" style={{ gridColumn: 'span 2' }}>
              <label className="field-label" htmlFor="prm-title">Permit title</label>
              <input id="prm-title" className="input-underline" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g., Night trenching clearance" />
            </div>
            <div className="field">
              <label className="field-label" htmlFor="prm-dept">Department</label>
              <select id="prm-dept" className="input-underline select-underline" value={department} onChange={(e) => setDepartment(e.target.value)}>
                {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label className="field-label" htmlFor="prm-date">Valid until</label>
              <input id="prm-date" type="date" className="input-underline" value={validUntil} onChange={(e) => setValidUntil(e.target.value)} />
            </div>
          </div>
          <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
            <button type="button" className="btn-secondary" onClick={() => setAdding(false)}>Cancel</button>
            <button type="submit" className="btn-primary">Create permit</button>
          </div>
        </form>
      )}

      <section className="bento-card anim-enter delay-1">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Permit ID</th>
                <th>Clearance Title</th>
                <th>Department</th>
                <th>Ward</th>
                <th>Valid Until</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {permits.map((p) => (
                <tr key={p.id}>
                  <td className="mono" style={{ fontWeight: 700, color: '#1E2A44' }}>
                    <FileBadge2 size={13} style={{ verticalAlign: -2, marginRight: 5, color: '#1E929E' }} />
                    {p.reference}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{p.title}</div>
                    <div className="card-meta mono">Linked: {p.linkedIssue}</div>
                  </td>
                  <td>{p.department}</td>
                  <td>{p.ward}</td>
                  <td className="mono" style={{ fontSize: 12 }}>{p.validUntil}</td>
                  <td><StatusPill tone={toneFor(p.status)} label={p.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
