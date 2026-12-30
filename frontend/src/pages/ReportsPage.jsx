import { Download } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { getStatusCounts, isOverdue } from '../utils/workflow';
import { exportComplaintsToCsv } from '../utils/csvExport';
import { ProgressBar } from '../components/ProgressBar';
import { StatusPill } from '../components/StatusPill';

export function ReportsPage() {
  const { complaints, departments } = useData();
  const { activeOrg } = useAuth();
  const { showToast } = useToast();

  const counts = getStatusCounts(complaints);
  const breached = complaints.filter(isOverdue);

  const handleExport = () => {
    exportComplaintsToCsv(complaints, `${activeOrg.shortCode.toLowerCase()}-sla-report.csv`);
    showToast('SLA report downloaded as CSV.', 'success');
  };

  return (
    <>
      <div className="page-header anim-enter">
        <div>
          <h1 className="page-title">Reports & SLA Monitoring</h1>
          <p className="page-subtitle">Resolution metrics, breach tracking, and audit-ready CSV export</p>
        </div>
        <button type="button" className="btn-primary" onClick={handleExport}>
          <Download size={15} /> Export CSV report
        </button>
      </div>

      <div className="bento-grid">
        <section className="hero-kpi col-span-4 anim-enter delay-1">
          <div className="hero-kpi-label"><span>On-time SLA Rate</span></div>
          <div className="hero-kpi-num">
            {complaints.length ? Math.round(((complaints.length - breached.length) / complaints.length) * 100) : 100}%
          </div>
          <div className="hero-kpi-delta">
            <strong>{breached.length}</strong> breached · <strong>{counts.resolved}</strong> resolved/verified
          </div>
        </section>

        <section className="bento-card col-span-8 anim-enter delay-2">
          <h2 className="card-title">Department Capacity & SLA Compliance</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {departments.map((d) => (
              <div key={d.id} style={{ display: 'grid', gridTemplateColumns: '180px 1fr 56px', alignItems: 'center', gap: 14 }}>
                <span style={{ fontWeight: 600, fontSize: 13 }}>{d.name}</span>
                <ProgressBar value={d.loadPct} color={d.loadPct >= 85 ? '#DC2626' : d.color} />
                <span className="mono" style={{ textAlign: 'right', fontSize: 12, fontWeight: 700 }}>{d.loadPct}%</span>
              </div>
            ))}
          </div>
        </section>

        <section className="bento-card col-span-12 anim-enter delay-3">
          <div className="card-head">
            <h2 className="card-title">SLA Breach Watchlist</h2>
            <StatusPill tone={breached.length > 0 ? 'red' : 'emerald'} label={`${breached.length} breached`} />
          </div>
          {breached.length === 0 ? (
            <p className="card-meta">Zero breached requests. Every active case is inside target response hours.</p>
          ) : (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Reference</th>
                    <th>Title</th>
                    <th>Department</th>
                    <th>Severity</th>
                    <th>Assignee</th>
                  </tr>
                </thead>
                <tbody>
                  {breached.map((c) => (
                    <tr key={c.id}>
                      <td className="mono" style={{ fontWeight: 700, color: '#DC2626' }}>{c.reference}</td>
                      <td style={{ fontWeight: 600 }}>{c.title}</td>
                      <td>{c.department}</td>
                      <td><StatusPill tone="red" label={c.severity} /></td>
                      <td>{c.assignedTo || 'Unassigned'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
