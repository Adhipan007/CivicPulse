import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Map, List, Sparkles, CopyCheck, Search } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES } from '../mocks/departments';
import { getDisplayStatus } from '../utils/workflow';
import { formatSlaRemaining } from '../utils/priority';
import { StatusPill } from '../components/StatusPill';
import { IssueMap } from '../components/IssueMap';

export function RequestsPage() {
  const { complaints, wards, departments, setSelectedComplaintId } = useData();
  const { activeOrg } = useAuth();
  const [searchParams] = useSearchParams();

  const [view, setView] = useState(searchParams.get('view') === 'map' ? 'map' : 'table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [wardFilter, setWardFilter] = useState('All');
  const [deptFilter, setDeptFilter] = useState('All');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return complaints.filter((c) => {
      const ds = getDisplayStatus(c);
      if (statusFilter !== 'All' && ds.key !== statusFilter) return false;
      if (categoryFilter !== 'All' && c.category !== categoryFilter) return false;
      if (wardFilter !== 'All' && c.ward !== wardFilter) return false;
      if (deptFilter !== 'All' && c.department !== deptFilter) return false;
      if (q && !(`${c.reference} ${c.title} ${c.address} ${c.assignedTo}`.toLowerCase().includes(q))) {
        return false;
      }
      return true;
    });
  }, [complaints, search, statusFilter, categoryFilter, wardFilter, deptFilter]);

  return (
    <>
      <div className="page-header anim-enter">
        <div>
          <h1 className="page-title">Requests</h1>
          <p className="page-subtitle">
            {filtered.length} of {complaints.length} civic issues in {activeOrg.name}
          </p>
        </div>

        <div className="segmented" role="tablist" aria-label="View mode">
          <button type="button" role="tab" aria-selected={view === 'table'} className={view === 'table' ? 'is-active' : ''} onClick={() => setView('table')}>
            <List size={14} /> Table
          </button>
          <button type="button" role="tab" aria-selected={view === 'map'} className={view === 'map' ? 'is-active' : ''} onClick={() => setView('map')}>
            <Map size={14} /> Map view
          </button>
        </div>
      </div>

      <div className="filters-bar anim-enter delay-1">
        <div className="filter-item" style={{ flex: 1, minWidth: 180 }}>
          <label htmlFor="flt-search">Search</label>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, borderBottom: '1.5px solid var(--underline)', paddingBottom: 4 }}>
            <Search size={13} color="#667085" />
            <input
              id="flt-search"
              style={{ border: 'none', background: 'transparent', outline: 'none', width: '100%', fontSize: 13 }}
              placeholder="Ref, title, or assignee…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="filter-item">
          <label htmlFor="flt-status">Status</label>
          <select id="flt-status" className="input-underline select-underline" style={{ padding: '4px 20px 5px 0', fontSize: 13 }} value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="All">All statuses</option>
            <option value="Active">Active</option>
            <option value="In Review">In Review</option>
            <option value="Overdue">Overdue</option>
            <option value="Resolved">Resolved</option>
          </select>
        </div>

        <div className="filter-item">
          <label htmlFor="flt-cat">Category</label>
          <select id="flt-cat" className="input-underline select-underline" style={{ padding: '4px 20px 5px 0', fontSize: 13 }} value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)}>
            <option value="All">All categories</option>
            {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="filter-item">
          <label htmlFor="flt-ward">Ward</label>
          <select id="flt-ward" className="input-underline select-underline" style={{ padding: '4px 20px 5px 0', fontSize: 13 }} value={wardFilter} onChange={(e) => setWardFilter(e.target.value)}>
            <option value="All">All wards</option>
            {wards.map((w) => <option key={w.id} value={w.name}>{w.name}</option>)}
          </select>
        </div>

        <div className="filter-item">
          <label htmlFor="flt-team">Team</label>
          <select id="flt-team" className="input-underline select-underline" style={{ padding: '4px 20px 5px 0', fontSize: 13 }} value={deptFilter} onChange={(e) => setDeptFilter(e.target.value)}>
            <option value="All">All teams</option>
            {departments.map((d) => <option key={d.id} value={d.name}>{d.name}</option>)}
          </select>
        </div>
      </div>

      {view === 'map' ? (
        <section className="bento-card anim-enter delay-2">
          <div className="card-head">
            <div>
              <h2 className="card-title">Geospatial Issue Map</h2>
              <p className="card-meta">Click any pin to inspect AI suggestions, duplicates, and workflow actions</p>
            </div>
            <span className="mono" style={{ fontSize: 12, color: 'var(--ink-muted)' }}>{filtered.length} pins</span>
          </div>
          <IssueMap
            complaints={filtered}
           center={[11.1271, 78.6569]} height={440}
            onSelect={(id) => setSelectedComplaintId(id)}
          />
        </section>
      ) : (
        <section className="bento-card anim-enter delay-2">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Reference</th>
                  <th>Issue</th>
                  <th>Ward</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>SLA</th>
                  <th>Assignee</th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: 30, color: 'var(--ink-muted)' }}>
                      No requests match these filters.
                    </td>
                  </tr>
                ) : (
                  filtered.map((c) => {
                    const ds = getDisplayStatus(c);
                    return (
                      <tr key={c.id} onClick={() => setSelectedComplaintId(c.id)}>
                        <td className="mono" style={{ fontWeight: 700, color: '#1E929E', whiteSpace: 'nowrap' }}>{c.reference}</td>
                        <td>
                          <div className="issue-title-cell">{c.title}</div>
                          <div className="issue-sub-cell">
                            <span>{c.category}</span>
                            {c.aiSuggestion && !c.aiSuggestion.approved && (
                              <span className="tag-chip is-ai"><Sparkles size={10} /> AI review</span>
                            )}
                            {c.duplicateCandidates?.some((d) => d.decision === 'pending') && (
                              <span className="tag-chip is-dup"><CopyCheck size={10} /> Duplicate</span>
                            )}
                          </div>
                        </td>
                        <td style={{ fontSize: 12.5, color: 'var(--ink-secondary)', whiteSpace: 'nowrap' }}>{c.ward.split(' · ')[0]}</td>
                        <td><StatusPill tone={ds.tone} label={ds.label} /></td>
                        <td><span className={`priority-chip is-${c.priorityMeta?.level}`}>{c.priorityScore}</span></td>
                        <td className="mono" style={{ fontSize: 11.5, color: ds.tone === 'red' ? '#DC2626' : 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
                          {formatSlaRemaining(c.slaDeadline, c.status)}
                        </td>
                        <td style={{ fontSize: 12.5, whiteSpace: 'nowrap', color: c.assignedTo ? 'var(--ink-secondary)' : '#B45309' }}>
                          {c.assignedTo || 'Unassigned'}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
