import { Lock } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { formatRelativeTime } from '../utils/priority';

export function AuditLogPage() {
  const { auditLogs } = useData();
  const { activeOrg } = useAuth();

  return (
    <>
      <div className="page-header anim-enter">
        <div>
          <h1 className="page-title">Audit Log</h1>
          <p className="page-subtitle">Append-only immutable trail for {activeOrg.name} — records cannot be edited or deleted</p>
        </div>
        <span className="status-pill is-navy">
          <Lock size={12} /> Read-only · Append-only
        </span>
      </div>

      <section className="bento-card anim-enter delay-1">
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Time</th>
                <th>Actor</th>
                <th>Action</th>
                <th>Entity Ref</th>
                <th>Old Value</th>
                <th>New Value</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr key={log.id} style={{ cursor: 'default' }}>
                  <td className="mono" style={{ fontSize: 11.5, color: 'var(--ink-muted)', whiteSpace: 'nowrap' }}>
                    {formatRelativeTime(log.timestamp)}
                  </td>
                  <td>
                    <div style={{ fontWeight: 600 }}>{log.actor}</div>
                    <div style={{ fontSize: 11, color: 'var(--ink-subtle)' }}>{log.role}</div>
                  </td>
                  <td>
                    <span className="tag-chip is-ai mono">{log.action}</span>
                  </td>
                  <td className="mono" style={{ fontWeight: 700, color: '#1E929E' }}>{log.entityRef}</td>
                  <td className="mono" style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{log.oldValue}</td>
                  <td className="mono" style={{ fontSize: 11.5, color: '#177A4C', fontWeight: 600 }}>{log.newValue}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
