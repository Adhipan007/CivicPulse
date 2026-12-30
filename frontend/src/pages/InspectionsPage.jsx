import { Wifi, WifiOff, RefreshCw, CheckCircle2, ClipboardCheck } from 'lucide-react';
import { useData } from '../context/DataContext';
import { useOffline } from '../context/OfflineContext';
import { useToast } from '../context/ToastContext';
import { getDisplayStatus } from '../utils/workflow';
import { formatRelativeTime } from '../utils/priority';
import { StatusPill } from '../components/StatusPill';

export function InspectionsPage() {
  const { complaints, transitionStatus, addComment, setSelectedComplaintId } = useData();
  const { isOffline, toggleOffline, queue, clearQueue, isSyncing, setIsSyncing, lastSyncedAt } = useOffline();
  const { showToast } = useToast();

  const fieldCases = complaints.filter((c) => ['Assigned', 'In Progress', 'Reopened'].includes(c.status));

  const handleSync = () => {
    if (isOffline) {
      showToast('Reconnect online before syncing queued updates.', 'warning');
      return;
    }
    if (queue.length === 0) return;
    setIsSyncing(true);
    setTimeout(async () => {
      // Several queued changes to one issue move its version on, so track that.
      const applied = {};
      const failed = [];
      for (const item of queue) {
        if (item.type === 'STATUS_TRANSITION') {
          const expected = item.baseVersion + (applied[item.complaintId] || 0);
          const res = await transitionStatus(item.complaintId, item.nextStatus, `${item.note} (synced)`, expected);
          if (res.ok) applied[item.complaintId] = (applied[item.complaintId] || 0) + 1;
          else failed.push(item);
        } else if (item.type === 'COMMENT') {
          const res = await addComment(item.complaintId, `${item.text} (synced from offline queue)`);
          if (res && !res.ok) failed.push(item);
        }
      }
      const done = queue.length - failed.length;
      clearQueue(failed);
      setIsSyncing(false);
      showToast(
        failed.length ? `${done} synced, ${failed.length} not applied (changed or not permitted). They stay in the queue.` : `${done} update${done === 1 ? '' : 's'} applied.`,
        failed.length ? 'warning' : 'success'
      );
    }, 550);
  };

  return (
    <>
      <div className="page-header anim-enter">
        <div>
          <h1 className="page-title">Field Inspections</h1>
          <p className="page-subtitle">Mobile-ready crew queue with offline persistence and safe conflict-checked sync</p>
        </div>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn-secondary" onClick={toggleOffline}>
            {isOffline ? <Wifi size={15} color="#177A4C" /> : <WifiOff size={15} color="#D97706" />}
            <span>{isOffline ? 'Go back online' : 'Simulate offline'}</span>
          </button>
          <button type="button" className="btn-primary" disabled={queue.length === 0 || isOffline || isSyncing} onClick={handleSync}>
            <RefreshCw size={14} className={isSyncing ? 'spin' : ''} />
            <span>{isSyncing ? 'Syncing…' : `Sync queue (${queue.length})`}</span>
          </button>
        </div>
      </div>

      {/* Sync Queue Panel */}
      <section className="bento-card anim-enter delay-1" style={{ background: isOffline ? 'var(--amber-bg)' : 'var(--surface-elevated)' }}>
        <div className="card-head">
          <div>
            <h2 className="card-title">Offline Sync Queue</h2>
            <p className="card-meta">Last synced {formatRelativeTime(lastSyncedAt)} · Protected by idempotency keys</p>
          </div>
          <StatusPill tone={queue.length > 0 ? 'amber' : 'emerald'} label={queue.length > 0 ? `${queue.length} pending` : 'All synced'} />
        </div>
        {queue.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--emerald)', fontWeight: 600 }}>
            <CheckCircle2 size={16} /> No pending offline updates. Toggle “Simulate offline” and update any case to test!
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {queue.map((q) => (
              <div key={q.id} style={{ padding: '10px 12px', borderRadius: 10, background: 'var(--surface-elevated)', border: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <div>
                  <span className="mono" style={{ fontWeight: 700, color: '#1E929E', marginRight: 8 }}>{q.reference}</span>
                  <strong style={{ fontSize: 13 }}>{q.type === 'STATUS_TRANSITION' ? `Move to ${q.nextStatus}` : 'Inspection note'}</strong>
                  {q.text && <span style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}> — “{q.text}”</span>}
                </div>
                <span className="mono" style={{ fontSize: 11, color: 'var(--ink-subtle)' }}>{q.idempotencyKey}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Assigned Field Cases */}
      <div className="bento-grid anim-enter delay-2">
        {fieldCases.map((c) => {
          const ds = getDisplayStatus(c);
          return (
            <article key={c.id} className="bento-card col-span-4" style={{ cursor: 'pointer' }} onClick={() => setSelectedComplaintId(c.id)}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="mono" style={{ fontWeight: 700, color: '#1E929E', fontSize: 12 }}>{c.reference}</span>
                <StatusPill tone={ds.tone} label={ds.label} />
              </div>
              <h3 style={{ fontSize: 15, lineHeight: 1.3 }}>{c.title}</h3>
              <p style={{ fontSize: 12.5, color: 'var(--ink-muted)' }}>{c.address} · {c.ward.split(' · ')[0]}</p>
              <div style={{ marginTop: 'auto', paddingTop: 10, borderTop: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', fontSize: 12 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontWeight: 600 }}>
                  <ClipboardCheck size={13} color="#1E2A44" /> {c.assignedTo || 'Unassigned'}
                </span>
                <span className="mono" style={{ color: 'var(--ink-subtle)' }}>v{c.version}</span>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
