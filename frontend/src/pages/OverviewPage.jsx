import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Sparkles, CopyCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { getDisplayStatus, getStatusCounts } from '../utils/workflow';
import { formatRelativeTime, formatSlaRemaining } from '../utils/priority';
import { StatusBox } from '../components/StatusBox';
import { StatusPill } from '../components/StatusPill';
import { Sparkline } from '../components/Sparkline';
import { ProgressBar } from '../components/ProgressBar';
import { ReassignModal } from '../components/ReassignModal';

export function OverviewPage() {
  const { activeOrg, user } = useAuth();
  const { complaints, departments, auditLogs, setSelectedComplaintId } = useData();
  const navigate = useNavigate();

  const [statusFilter, setStatusFilter] = useState('All');
  const [reassignOpen, setReassignOpen] = useState(false);

  const counts = useMemo(() => getStatusCounts(complaints), [complaints]);
  const resolvedPct = complaints.length
    ? Math.round(((counts.resolved + Math.max(0, counts.active - 1)) / Math.max(1, complaints.length)) * 88)
    : 92;

  const filteredRequests = useMemo(() => {
    if (statusFilter === 'All') return complaints.slice(0, 6);
    return complaints.filter((c) => getDisplayStatus(c).key === statusFilter).slice(0, 6);
  }, [complaints, statusFilter]);

  const toggleFilter = (key) => {
    setStatusFilter((prev) => (prev === key ? 'All' : key));
  };

  const timelineItems = useMemo(() => {
    return auditLogs.slice(0, 6).map((log) => ({
      id: log.id,
      color:
        log.action.includes('BREACH') || log.action.includes('REOPEN')
          ? '#DC2626'
          : log.action.includes('AI_')
          ? '#1E929E'
          : log.action.includes('ASSIGN')
          ? '#D97706'
          : '#177A4C',
      actor: log.actor,
      action: log.action.replaceAll('_', ' ').toLowerCase(),
      ref: log.entityRef,
      newValue: log.newValue,
      time: formatRelativeTime(log.timestamp),
    }));
  }, [auditLogs]);

  return (
    <>
      <div className="page-header anim-enter">
        <div>
          <h1 className="page-title">Overview</h1>
          <p className="page-subtitle">
            {activeOrg.name} · Signed in as <strong>{user?.name}</strong> ({user?.role})
          </p>
        </div>
        {statusFilter !== 'All' && (
          <button type="button" className="btn-ghost" onClick={() => setStatusFilter('All')}>
            Showing: <strong>{statusFilter}</strong> × Clear
          </button>
        )}
      </div>

      <div className="bento-grid">
        {/* Row 1: Deep Navy Hero KPI (col 4) + 4-Cell Interactive Status Strip (col 8) */}
        <section className="hero-kpi col-span-4 anim-enter delay-1" aria-label="Resolution health KPI">
          <div className="hero-kpi-label">
            <span>SLA Compliance Index</span>
            <span className="mono" style={{ opacity: 0.8 }}>30d</span>
          </div>
          <div className="hero-kpi-num">{Math.min(99, Math.max(76, resolvedPct))}%</div>
          <div className="hero-kpi-bottom">
            <div className="hero-kpi-delta">
              <strong>+4.8%</strong> vs last cycle
              <br />
              <span>{complaints.length} tracked civic issues</span>
            </div>
            <Sparkline data={[71, 74, 73, 79, 82, 81, 86, Math.min(99, Math.max(76, resolvedPct))]} />
          </div>
        </section>

        <section className="bento-card col-span-8 anim-enter delay-2" style={{ justifyContent: 'center' }} aria-label="Issue status breakdown">
          <div className="card-head">
            <h2 className="card-title">Live Status Pulse</h2>
            <span className="card-meta">Tap or hover a status box to inspect & filter</span>
          </div>
          <div className="status-strip">
            <StatusBox
              label="Active"
              count={counts.active}
              tone="teal"
              meta="Assigned / In Progress"
              delta="LIVE"
              isActive={statusFilter === 'Active'}
              onClick={() => toggleFilter('Active')}
            />
            <StatusBox
              label="Resolved"
              count={counts.resolved}
              tone="emerald"
              meta="Resolved & Verified"
              delta="+12%"
              isActive={statusFilter === 'Resolved'}
              onClick={() => toggleFilter('Resolved')}
            />
            <StatusBox
              label="In Review"
              count={counts.inReview}
              tone="amber"
              meta="Submitted / Triaged"
              delta="AI"
              isActive={statusFilter === 'In Review'}
              onClick={() => toggleFilter('In Review')}
            />
            <StatusBox
              label="Overdue"
              count={counts.overdue}
              tone="red"
              meta="Past SLA deadline"
              delta={counts.overdue > 0 ? 'SLA!' : 'OK'}
              isActive={statusFilter === 'Overdue'}
              onClick={() => toggleFilter('Overdue')}
            />
          </div>
        </section>

        {/* Row 2: Active Requests Table (col 8) + Live Activity Timeline (col 4) */}
        <section className="bento-card col-span-8 anim-enter delay-3">
          <div className="card-head">
            <div>
              <h2 className="card-title">
                {statusFilter === 'All' ? 'Active Requests Queue' : `${statusFilter} Requests`}
              </h2>
              <p className="card-meta">Ranked by transparent priority score (severity, age, area, SLA)</p>
            </div>
            <button type="button" className="btn-ghost" onClick={() => navigate('/requests')}>
              View all <ArrowRight size={14} />
            </button>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Status</th>
                  <th>Priority</th>
                  <th>SLA</th>
                  <th>Assignee</th>
                </tr>
              </thead>
              <tbody>
                {filteredRequests.length === 0 ? (
                  <tr>
                    <td colSpan={5} style={{ textAlign: 'center', padding: 26, color: 'var(--ink-muted)' }}>
                      No requests match the selected filter.
                    </td>
                  </tr>
                ) : (
                  filteredRequests.map((c) => {
                    const ds = getDisplayStatus(c);
                    return (
                      <tr key={c.id} onClick={() => setSelectedComplaintId(c.id)}>
                        <td>
                          <div className="issue-title-cell">{c.title}</div>
                          <div className="issue-sub-cell">
                            <span className="mono" style={{ color: '#1E929E', fontWeight: 600 }}>{c.reference}</span>
                            <span>· {c.ward.split(' · ')[0]}</span>
                            {c.aiSuggestion && !c.aiSuggestion.approved && (
                              <span className="tag-chip is-ai">
                                <Sparkles size={10} /> AI pending
                              </span>
                            )}
                            {c.duplicateCandidates?.some((d) => d.decision === 'pending') && (
                              <span className="tag-chip is-dup">
                                <CopyCheck size={10} /> Duplicate?
                              </span>
                            )}
                          </div>
                        </td>
                        <td>
                          <StatusPill tone={ds.tone} label={ds.label} />
                        </td>
                        <td>
                          <span className={`priority-chip is-${c.priorityMeta?.level}`}>
                            {c.priorityScore}
                          </span>
                        </td>
                        <td className="mono" style={{ fontSize: 11.5, color: ds.tone === 'red' ? '#DC2626' : 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
                          {formatSlaRemaining(c.slaDeadline, c.status)}
                        </td>
                        <td style={{ fontSize: 12.5, color: c.assignedTo ? 'var(--ink-secondary)' : '#B45309', whiteSpace: 'nowrap' }}>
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

        <section className="bento-card col-span-4 anim-enter delay-4">
          <div className="card-head">
            <div>
              <h2 className="card-title">Live Activity Timeline</h2>
              <p className="card-meta">Immutable event stream</p>
            </div>
            <button type="button" className="btn-ghost" style={{ fontSize: 12 }} onClick={() => navigate('/audit-log')}>
              Audit log
            </button>
          </div>

          <div className="timeline">
            {timelineItems.map((item) => (
              <div className="timeline-item" key={item.id}>
                <div className="timeline-dot" style={{ background: item.color }} />
                <div>
                  <div className="timeline-text">
                    <strong>{item.actor}</strong> {item.action} on{' '}
                    <span className="mono" style={{ fontSize: 11.5, color: '#1E2A44' }}>{item.ref}</span>
                  </div>
                  <div className="timeline-time">{item.time} · {item.newValue}</div>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Row 3: Cyan Department Load Tile (col 5) + Operational Quick Insights (col 7) */}
        <section className="dept-tile col-span-5 anim-enter delay-5" aria-label="Department load">
          <div className="dept-tile-geo-tri" aria-hidden="true" />
          <div className="dept-tile-geo-arc" aria-hidden="true" />
          <div className="dept-tile-geo-dots" aria-hidden="true" />

          <div className="dept-tile-head">
            <div>
              <h2 className="dept-tile-title">Department Load</h2>
              <p style={{ fontSize: 12, color: 'rgba(30,42,68,0.78)' }}>Live capacity utilization across teams</p>
            </div>
            <button
              type="button"
              className="btn-secondary"
              style={{ fontSize: 11.5, padding: '6px 10px', background: 'rgba(253,252,250,0.92)' }}
              onClick={() => navigate('/departments')}
            >
              Manage
            </button>
          </div>

          <div className="dept-tile-list">
            {departments.map((d) => (
              <div className="dept-row" key={d.id}>
                <div className="dept-row-top">
                  <span>{d.name}</span>
                  <span className="mono" style={{ fontSize: 12, color: d.loadPct >= 85 ? '#DC2626' : '#1E2A44' }}>
                    {d.loadPct}%
                  </span>
                </div>
                <ProgressBar value={d.loadPct} color={d.loadPct >= 85 ? '#F04E23' : d.color} />
              </div>
            ))}
          </div>
        </section>

        <section className="bento-card col-span-7 anim-enter delay-6" style={{ justifyContent: 'space-between' }}>
          <div className="card-head">
            <div>
              <h2 className="card-title">Human-in-the-Loop Triage & SLA Summary</h2>
              <p className="card-meta">AI suggestions and potential duplicates wait for staff sign-off</p>
            </div>
            <button type="button" className="btn-ghost" onClick={() => navigate('/requests?view=map')}>
              Open map <ArrowRight size={14} />
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12 }}>
            <div style={{ padding: '14px', borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
              <span className="field-label">Pending AI Review</span>
              <div className="tabular" style={{ fontSize: 28, fontWeight: 800, color: '#1E2A44', marginTop: 4 }}>
                {complaints.filter((c) => c.aiSuggestion && !c.aiSuggestion.approved).length}
              </div>
              <span className="card-meta">Awaiting staff approval</span>
            </div>
            <div style={{ padding: '14px', borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
              <span className="field-label">Duplicate Flags</span>
              <div className="tabular" style={{ fontSize: 28, fontWeight: 800, color: '#C92C4A', marginTop: 4 }}>
                {complaints.filter((c) => c.duplicateCandidates?.some((d) => d.decision === 'pending')).length}
              </div>
              <span className="card-meta">Never auto-merged</span>
            </div>
            <div style={{ padding: '14px', borderRadius: 12, background: 'var(--surface-muted)', border: '1px solid var(--border)' }}>
              <span className="field-label">Verified Closures</span>
              <div className="tabular" style={{ fontSize: 28, fontWeight: 800, color: '#177A4C', marginTop: 4 }}>
                {complaints.filter((c) => c.status === 'Verified').length}
              </div>
              <span className="card-meta">Citizen-confirmed</span>
            </div>
          </div>

          {/* Bottom Notice Strip */}
          <div className="notice-strip">
            <div className="notice-strip-left">
              <div className="notice-icon">
                <AlertTriangle size={18} />
              </div>
              <div>
                <div className="notice-title">
                  {counts.overdue > 0
                    ? `${counts.overdue} request${counts.overdue > 1 ? 's' : ''} past SLA deadline`
                    : 'All active requests are currently within SLA'}
                </div>
                <div className="notice-sub">
                  {counts.overdue > 0
                    ? 'Escalate immediately to prevent citizen impact and audit penalties.'
                    : 'Response targets are healthy across all departments.'}
                </div>
              </div>
            </div>
            <div className="notice-actions">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => navigate('/requests?status=Overdue')}
              >
                Review overdue
              </button>
              <button
                type="button"
                className="btn-primary"
                disabled={counts.overdue === 0}
                onClick={() => setReassignOpen(true)}
              >
                Reassign all
              </button>
            </div>
          </div>
        </section>
      </div>

      <ReassignModal open={reassignOpen} onClose={() => setReassignOpen(false)} overdueCount={counts.overdue} />
    </>
  );
}
