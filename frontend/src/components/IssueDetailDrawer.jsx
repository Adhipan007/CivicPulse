import { useEffect, useState } from 'react';
import {
  X,
  Sparkles,
  CopyCheck,
  MapPin,
  Paperclip,
  Send,
  AlertTriangle,
  WifiOff,
  Check,
  GitBranch,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import { useAuth } from '../context/AuthContext';
import { useOffline } from '../context/OfflineContext';
import { useToast } from '../context/ToastContext';
import { ALLOWED_TRANSITIONS, canTransition, getDisplayStatus } from '../utils/workflow';
import { formatRelativeTime, formatSlaRemaining } from '../utils/priority';
import { CATEGORIES, SEVERITIES } from '../mocks/departments';
import { StatusPill } from './StatusPill';
import { ProgressBar } from './ProgressBar';

export function IssueDetailDrawer() {
  const {
    selectedComplaint: issue,
    setSelectedComplaintId,
    transitionStatus,
    assignIssue,
    reviewAiSuggestion,
    reviewDuplicate,
    addComment,
  } = useData();
  const { user, users } = useAuth();
  const isManager = user?.role === 'Department Manager';
  const isStaff = user?.role !== 'Resident';
  const { isOffline, enqueueUpdate } = useOffline();
  const { showToast } = useToast();

  const [commentText, setCommentText] = useState('');
  const [loadedVersion, setLoadedVersion] = useState(null);
  const [conflictMsg, setConflictMsg] = useState('');
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [overrideCategory, setOverrideCategory] = useState('');
  const [overrideSeverity, setOverrideSeverity] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [pickedOfficer, setPickedOfficer] = useState('');
  const [reassignReason, setReassignReason] = useState('');

  useEffect(() => {
    if (issue) {
      setLoadedVersion(issue.version);
      setConflictMsg('');
      setOverrideOpen(false);
      setOverrideCategory(issue.category);
      setOverrideSeverity(issue.severity);
      setReopenReason('');
      setPickedOfficer('');
      setReassignReason('');
    }
  }, [issue?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!issue) return null;

  const display = getDisplayStatus(issue);
  const nextStates = (ALLOWED_TRANSITIONS[issue.status] || []).filter((st) =>
    canTransition(user, issue, st)
  );
  const canAssign = isManager && ['Triaged', 'Assigned', 'In Progress', 'Reopened'].includes(issue.status);
  const officers = users.filter((u) => u.orgId === issue.orgId && u.role === 'Field Officer');

  const handleTransition = async (targetStatus) => {
    const reason = targetStatus === 'Reopened' ? reopenReason.trim() : '';
    if (targetStatus === 'Reopened' && !reason) {
      showToast('Enter a reason before reopening.', 'warning');
      return;
    }
    if (isOffline) {
      enqueueUpdate({
        complaintId: issue.id,
        reference: issue.reference,
        type: 'STATUS_TRANSITION',
        nextStatus: targetStatus,
        note: `Offline field transition to ${targetStatus}`,
        baseVersion: loadedVersion ?? issue.version,
      });
      showToast(`Offline mode: queued ${issue.reference} → ${targetStatus}.`, 'warning');
      return;
    }

    const res = await transitionStatus(issue.id, targetStatus, reason ? `Reopened: ${reason}` : `Updated by ${user?.name}`, loadedVersion ?? issue.version);
    if (!res.ok && res.reason !== 'conflict') return;
    if (!res.ok) {
      setConflictMsg(`Another user updated this record while you were viewing v${loadedVersion}. Reload to avoid overwriting their change.`);
      return;
    }
    setLoadedVersion((v) => (v ?? issue.version) + 1);
    setConflictMsg('');
  };

  const handleComment = (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;
    if (isOffline) {
      enqueueUpdate({
        complaintId: issue.id,
        reference: issue.reference,
        type: 'COMMENT',
        text: commentText.trim(),
        baseVersion: loadedVersion ?? issue.version,
      });
      setCommentText('');
      showToast(`Offline mode: inspection note queued for ${issue.reference}.`, 'warning');
      return;
    }
    addComment(issue.id, commentText.trim());
    setCommentText('');
  };

  return (
    <div className="overlay-backdrop is-drawer" onClick={() => setSelectedComplaintId(null)} role="dialog" aria-modal="true" aria-label={`Issue details for ${issue.reference}`}>
      <div className="drawer-panel" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
              <span className="mono" style={{ fontSize: 12.5, fontWeight: 700, color: '#1E929E' }}>{issue.reference}</span>
              <StatusPill tone={display.tone} label={display.label} />
              <span className="mono" style={{ fontSize: 11, color: 'var(--ink-subtle)' }}>v{issue.version}</span>
              <span style={{ fontSize: 11.5, fontWeight: 600, color: display.tone === 'red' ? '#DC2626' : 'var(--ink-muted)' }}>
                {formatSlaRemaining(issue.slaDeadline, issue.status)}
              </span>
            </div>
            <h2 style={{ fontSize: 17.5, lineHeight: 1.25 }}>{issue.title}</h2>
          </div>
          <button type="button" className="icon-btn" onClick={() => setSelectedComplaintId(null)} aria-label="Close details">
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {conflictMsg && (
            <div className="conflict-box" role="alert">
              <div style={{ display: 'flex', gap: 8 }}>
                <AlertTriangle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                <div>
                  <strong>Optimistic Lock Conflict</strong>
                  <p style={{ marginTop: 2 }}>{conflictMsg}</p>
                </div>
              </div>
              <button
                type="button"
                className="btn-secondary"
                style={{ fontSize: 11.5, padding: '5px 10px' }}
                onClick={() => {
                  setLoadedVersion(issue.version);
                  setConflictMsg('');
                  showToast('Synced latest version.', 'info');
                }}
              >
                Reload v{issue.version}
              </button>
            </div>
          )}

          {isOffline && (
            <div className="conflict-box" style={{ background: 'var(--amber-bg)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 7, fontWeight: 600 }}>
                <WifiOff size={15} /> Offline field mode active — changes will queue locally and sync safely.
              </span>
            </div>
          )}

          <p style={{ fontSize: 13.5, color: 'var(--ink-secondary)', lineHeight: 1.55 }}>{issue.description}</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10, fontSize: 12.5 }}>
            <div style={{ padding: '10px 12px', background: 'var(--surface-muted)', borderRadius: 10 }}>
              <span className="field-label">Location & Ward</span>
              <div style={{ fontWeight: 600, marginTop: 3, display: 'flex', alignItems: 'center', gap: 5 }}>
                <MapPin size={13} color="#1E929E" /> {issue.ward}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{issue.address}</div>
            </div>
            <div style={{ padding: '10px 12px', background: 'var(--surface-muted)', borderRadius: 10 }}>
              <span className="field-label">Department & Assignee</span>
              <div style={{ fontWeight: 600, marginTop: 3 }}>{issue.department}</div>
              <div style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>
                {issue.assignedTo ? `Assigned: ${issue.assignedTo}` : 'Unassigned'}
              </div>
            </div>
          </div>

          {/* Workflow Transition Controls */}
          <div style={{ padding: '14px 16px', background: 'var(--surface-elevated)', border: '1px solid var(--border)', borderRadius: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
              <span className="card-title" style={{ fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
                <GitBranch size={14} color="#1E2A44" /> Workflow State: <strong>{issue.status}</strong>
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {nextStates.length > 0 ? (
                nextStates.map((st) => (
                  <button key={st} type="button" className="btn-navy" style={{ fontSize: 12.5, padding: '7px 13px' }} onClick={() => handleTransition(st)}>
                    Move to {st}
                  </button>
                ))
              ) : (
                <span className="card-meta">No transitions permitted for your role ({user?.role}) from {issue.status}.</span>
              )}

            </div>

            {nextStates.includes('Reopened') && (
              <input className="input-underline" aria-label="Reason for reopening" placeholder="Reason for reopening (required to reopen)" value={reopenReason} onChange={(e) => setReopenReason(e.target.value)} />
            )}

            {canAssign && (
              <div className="flex flex-wrap items-end gap-2 border-t border-slate-200 pt-3">
                <select aria-label="Choose field officer" className="role-switch-inline" style={{ padding: '7px 10px' }} value={pickedOfficer} onChange={(e) => setPickedOfficer(e.target.value)}>
                  <option value="">{issue.assignedTo ? 'Reassign to…' : 'Choose officer…'}</option>
                  {officers.filter((o) => o.name !== issue.assignedTo).map((o) => (
                    <option key={o.id} value={o.name}>{o.name} · {o.department}</option>
                  ))}
                </select>
                {issue.assignedTo && pickedOfficer && (
                  <input className="input-underline min-w-40 flex-1" aria-label="Reason for reassignment" placeholder="Reason (required)" value={reassignReason} onChange={(e) => setReassignReason(e.target.value)} />
                )}
                {pickedOfficer && (
                  <button type="button" className="btn-primary" disabled={Boolean(issue.assignedTo) && !reassignReason.trim()}
                    onClick={async () => {
                      if (await assignIssue(issue.id, pickedOfficer, issue.department, reassignReason)) {
                        setLoadedVersion(issue.version + 1);
                        setPickedOfficer('');
                        setReassignReason('');
                      }
                    }}>
                    Confirm: assign {issue.reference} to {pickedOfficer}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Transparent Priority Score Breakdown */}
          {isStaff && <div style={{ padding: '14px 16px', background: 'var(--surface-elevated)', border: '1px solid var(--border)', borderRadius: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
              <span className="card-title" style={{ fontSize: 13 }}>Priority Score Breakdown</span>
              <span className={`priority-chip is-${issue.priorityMeta?.level}`}>
                {issue.priorityScore}/100 · {issue.priorityMeta?.label}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              {issue.priorityMeta?.breakdown.map((b) => (
                <div key={b.label} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: 'var(--ink-secondary)' }}>
                    <span>{b.label}</span>
                    <span className="mono">{b.value}/{b.max}</span>
                  </div>
                  <ProgressBar value={(b.value / b.max) * 100} color="#1E2A44" />
                </div>
              ))}
            </div>
          </div>}

          {/* Human-in-the-Loop AI Suggestion */}
          {isStaff && issue.aiSuggestion && (
            <div className="ai-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13, color: '#1E2A44' }}>
                  <Sparkles size={14} color="#1E929E" /> AI Triage Suggestion ({issue.aiSuggestion.confidence}%)
                </span>
                {issue.aiSuggestion.approved && (
                  <span className="status-pill is-emerald">
                    <Check size={12} /> {issue.aiSuggestion.overridden ? 'Overridden' : 'Approved'} by {issue.aiSuggestion.reviewedBy}
                  </span>
                )}
              </div>
              <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>
                Suggested: <strong>{issue.aiSuggestion.suggestedCategory}</strong> · Urgency: <strong>{issue.aiSuggestion.suggestedUrgency}</strong>.
                {' '}Staff approval is mandatory before automated routing.
              </p>

              {!issue.aiSuggestion.approved && isManager && !overrideOpen && (
                <div style={{ display: 'flex', gap: 8 }}>
                  <button
                    type="button"
                    className="btn-primary"
                    style={{ fontSize: 12, padding: '7px 12px' }}
                    onClick={() => reviewAiSuggestion(issue.id, true)}
                  >
                    Approve & route
                  </button>
                  <button
                    type="button"
                    className="btn-secondary"
                    style={{ fontSize: 12, padding: '7px 12px' }}
                    onClick={() => setOverrideOpen(true)}
                  >
                    Override
                  </button>
                </div>
              )}

              {overrideOpen && (
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <select className="role-switch-inline" value={overrideCategory} onChange={(e) => setOverrideCategory(e.target.value)} style={{ padding: '6px 8px' }}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                  <select className="role-switch-inline" value={overrideSeverity} onChange={(e) => setOverrideSeverity(e.target.value)} style={{ padding: '6px 8px' }}>
                    {SEVERITIES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                  <button
                    type="button"
                    className="btn-navy"
                    style={{ fontSize: 12, padding: '6px 12px' }}
                    onClick={() => {
                      reviewAiSuggestion(issue.id, false, overrideCategory, overrideSeverity);
                      setOverrideOpen(false);
                    }}
                  >
                    Save override
                  </button>
                </div>
              )}
            </div>
          )}

          {/* Duplicate Human Review Panel */}
          {isStaff && issue.duplicateCandidates?.length > 0 && (
            <div className="dup-box">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13, color: '#C92C4A' }}>
                <CopyCheck size={15} /> Potential Duplicate Detected (Human Review)
              </div>
              {issue.duplicateCandidates.map((dup) => (
                <div key={dup.reference} style={{ background: 'var(--surface-elevated)', borderRadius: 10, padding: '10px 12px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                    <span style={{ fontSize: 12.5, fontWeight: 600 }}>
                      <span className="mono" style={{ color: '#C92C4A', marginRight: 6 }}>{dup.reference}</span>
                      {dup.title}
                    </span>
                    <span className="tag-chip is-dup">{dup.similarity}% match</span>
                  </div>
                  {dup.decision === 'pending' ? (
                    isManager ? (
                      <div style={{ display: 'flex', gap: 8 }}>
                        <button type="button" className="btn-secondary" style={{ fontSize: 11.5, padding: '5px 10px' }} onClick={() => reviewDuplicate(issue.id, dup.reference, 'linked')}>
                          Link as duplicate
                        </button>
                        <button type="button" className="btn-ghost" style={{ fontSize: 11.5 }} onClick={() => reviewDuplicate(issue.id, dup.reference, 'separate')}>
                          Keep separate
                        </button>
                      </div>
                    ) : (
                      <span className="card-meta">Awaiting manager review (never auto-deleted).</span>
                    )
                  ) : (
                    <span className="card-meta">Decision: <strong>{dup.decision === 'linked' ? 'Linked (both records preserved)' : 'Kept separate'}</strong></span>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Attachments */}
          {issue.attachments?.length > 0 && (
            <div>
              <p className="field-label" style={{ marginBottom: 6 }}>Attachments</p>
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {issue.attachments.map((att, i) => (
                  <div key={`${att.name}-${i}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 10px', borderRadius: 8, background: 'var(--surface-muted)', border: '1px solid var(--border)', fontSize: 12 }}>
                    <Paperclip size={13} color="#1E929E" />
                    <strong>{att.name}</strong>
                    <span style={{ color: 'var(--ink-subtle)' }}>{att.size}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Internal notes: staff only */}
          {isStaff && <div>
            <p className="field-label" style={{ marginBottom: 8 }}>Comments & Inspection Notes</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 10 }}>
              {issue.comments.length === 0 ? (
                <p className="card-meta">No comments yet.</p>
              ) : (
                issue.comments.map((c) => (
                  <div key={c.id} style={{ background: 'var(--surface-muted)', borderRadius: 10, padding: '9px 12px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, marginBottom: 3 }}>
                      <strong>{c.author} <span style={{ color: 'var(--ink-subtle)', fontWeight: 500 }}>· {c.role}</span></strong>
                      <span className="mono" style={{ color: 'var(--ink-subtle)' }}>{formatRelativeTime(c.createdAt)}</span>
                    </div>
                    <p style={{ fontSize: 12.5, color: 'var(--ink-secondary)' }}>{c.text}</p>
                  </div>
                ))
              )}
            </div>
            <form onSubmit={handleComment} style={{ display: 'flex', gap: 8 }}>
              <input
                className="input-underline"
                placeholder={isOffline ? 'Add offline inspection note…' : 'Add comment or inspection note…'}
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
              />
              <button type="submit" className="btn-primary" style={{ padding: '8px 14px' }} aria-label="Post comment">
                <Send size={14} />
              </button>
            </form>
          </div>}

          {/* Complete Immutable Status History */}
          <div>
            <p className="field-label" style={{ marginBottom: 10 }}>Complete Status & Audit History</p>
            <div className="timeline">
              {[...issue.history].reverse().map((h, i) => (
                <div className="timeline-item" key={`${h.status}-${i}`}>
                  <div className="timeline-dot" style={{ background: h.status === 'Resolved' || h.status === 'Verified' ? '#177A4C' : h.status === 'Reopened' ? '#DC2626' : '#0A7C74' }} />
                  <div>
                    <div className="timeline-text">
                      <strong>{h.status}</strong>{isStaff && <> — {h.note} <span style={{ color: 'var(--ink-muted)' }}>by {h.actor}</span></>}
                    </div>
                    <div className="timeline-time">{formatRelativeTime(h.at)}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
