import { RefreshCw, Shield } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { StatusPill } from '../components/StatusPill';

export function SettingsPage() {
  const { organisations, users, activeOrgId, isAdmin } = useAuth();
  const { slaConfigs, jobs, retryJob, updateSlaTarget } = useData();

  const orgUsers = users.filter((u) => u.orgId === activeOrgId);

  return (
    <>
      <div className="page-header anim-enter">
        <div>
          <h1 className="page-title">Settings & System Health</h1>
          <p className="page-subtitle">Organisations, role-based access, SLA rules, and idempotent background jobs</p>
        </div>
      </div>

      <div className="bento-grid">
        {/* Background Jobs Queue (Retry + Duplicate Prevention) */}
        <section className="bento-card col-span-12 anim-enter delay-1">
          <div className="card-head">
            <div>
              <h2 className="card-title">Background Jobs (Notifications & Image Processing)</h2>
              <p className="card-meta">Retrying keeps the original idempotency key so duplicate messages are never sent</p>
            </div>
          </div>
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Type</th>
                  <th>Task</th>
                  <th>Idempotency Key</th>
                  <th>Attempts</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((j) => (
                  <tr key={j.id} style={{ cursor: 'default' }}>
                    <td className="mono" style={{ fontSize: 11.5, fontWeight: 700 }}>{j.type}</td>
                    <td>{j.target}</td>
                    <td className="mono" style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{j.idempotencyKey}</td>
                    <td className="mono">{j.attempts}/{j.maxAttempts}</td>
                    <td>
                      <StatusPill
                        tone={j.status === 'Sent' ? 'emerald' : j.status === 'Failed' ? 'red' : 'amber'}
                        label={j.status}
                      />
                    </td>
                    <td>
                      {j.status !== 'Sent' ? (
                        <button type="button" className="btn-secondary" style={{ fontSize: 11.5, padding: '5px 10px' }} onClick={() => retryJob(j.id)}>
                          <RefreshCw size={12} /> Retry safely
                        </button>
                      ) : (
                        <span className="card-meta">Deduplicated</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* SLA Configurations */}
        <section className="bento-card col-span-6 anim-enter delay-2">
          <h2 className="card-title">SLA Target Configuration</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {slaConfigs.map((sla) => (
              <div key={sla.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, padding: '10px 12px', borderRadius: 10, background: 'var(--surface-muted)' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{sla.category}</div>
                  <div className="card-meta">{sla.severity} · Escalate at {sla.escalateAfterHours}h</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="number"
                    min={1}
                    max={168}
                    aria-label={`${sla.category} SLA hours`}
                    value={sla.targetHours}
                    disabled={!isAdmin}
                    onChange={(e) => updateSlaTarget(sla.id, e.target.value)}
                    style={{ width: 58, padding: '4px 6px', borderRadius: 6, border: '1px solid var(--border)', textAlign: 'right', fontFamily: 'var(--font-mono)' }}
                  />
                  <span className="card-meta">hrs</span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Users & Organisations */}
        <section className="bento-card col-span-6 anim-enter delay-3">
          <div className="card-head">
            <h2 className="card-title">Users & Roles ({orgUsers.length})</h2>
            <span className="status-pill is-navy"><Shield size={11} /> RBAC Active</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {orgUsers.map((u) => (
              <div key={u.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '9px 12px', borderRadius: 10, background: 'var(--surface-muted)' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: 13 }}>{u.name}</div>
                  <div className="card-meta">{u.email}</div>
                </div>
                <span className="tag-chip is-ai">{u.role}</span>
              </div>
            ))}
          </div>
          <div style={{ borderTop: '1px solid var(--border)', paddingTop: 10 }}>
            <p className="field-label" style={{ marginBottom: 6 }}>Tenant Organisations</p>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              {organisations.map((org) => (
                <span key={org.id} className={`status-pill ${org.id === activeOrgId ? 'is-teal' : 'is-navy'}`}>
                  {org.shortCode} · {org.name}
                </span>
              ))}
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
