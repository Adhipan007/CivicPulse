import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import { canTransition } from '../utils/workflow';
import { scopeForRole } from '../utils/access';
import { MOCK_COMPLAINTS } from '../mocks/complaints';
import { MOCK_DEPARTMENTS, MOCK_SLA_CONFIGS, MOCK_WARDS } from '../mocks/departments';
import { MOCK_PERMITS } from '../mocks/permits';
import { MOCK_AUDIT_LOGS } from '../mocks/auditLogs';
import { MOCK_JOBS } from '../mocks/jobs';
import { calculatePriority } from '../utils/priority';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';
import { ApiDataProvider } from './ApiDataProvider';
import { USE_MOCK_API } from '../api/client';

const DataContext = createContext(null);

function enrichComplaint(c) {
  const p = calculatePriority(c);
  return { ...c, priorityScore: p.score, priorityMeta: p };
}

export function DataProvider({ children }) {
  return USE_MOCK_API
    ? <DemoDataProvider>{children}</DemoDataProvider>
    : <ApiDataProvider context={DataContext}>{children}</ApiDataProvider>;
}

function DemoDataProvider({ children }) {
  const { user, users, activeOrgId } = useAuth();
  const { showToast } = useToast();

  const [allComplaints, setComplaintState] = useState(MOCK_COMPLAINTS);
  // Kept in step synchronously so several updates in a row (offline sync) see each other.
  const latest = useRef(MOCK_COMPLAINTS);
  const setAllComplaints = useCallback((updater) => {
    latest.current = updater(latest.current);
    setComplaintState(latest.current);
  }, []);
  const [allPermits, setAllPermits] = useState(MOCK_PERMITS);
  const [allAuditLogs, setAllAuditLogs] = useState(MOCK_AUDIT_LOGS);
  const [allJobs, setAllJobs] = useState(MOCK_JOBS);
  const [slaConfigs, setSlaConfigs] = useState(MOCK_SLA_CONFIGS);
  const [selectedComplaintId, setSelectedComplaintId] = useState(null);

  const appendAudit = useCallback(
    ({ action, entity, entityRef, oldValue, newValue, orgId }) => {
      const entry = {
        id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        orgId: orgId || activeOrgId,
        timestamp: new Date().toISOString(),
        actor: user?.name || 'System',
        role: user?.role || 'System',
        action,
        entity,
        entityRef,
        oldValue,
        newValue,
        immutable: true,
      };
      setAllAuditLogs((prev) => [entry, ...prev]);
    },
    [activeOrgId, user]
  );

  // Scoped strictly to active organisation (multi-tenant isolation)
  const complaints = useMemo(
    () =>
      scopeForRole(user, allComplaints.filter((c) => c.orgId === activeOrgId))
        .map(enrichComplaint)
        .sort((a, b) => b.priorityScore - a.priorityScore),
    [allComplaints, activeOrgId, user]
  );

  const departments = useMemo(
    () =>
      MOCK_DEPARTMENTS.filter((d) => d.orgId === activeOrgId).map((d) => {
        const openCount = complaints.filter(
          (c) => c.department === d.name && !['Resolved', 'Verified'].includes(c.status)
        ).length;
        const dynamicLoad = Math.min(100, Math.round(((d.openCases * 0.5 + openCount * 2) / d.capacity) * 100));
        return { ...d, activeCount: openCount, loadPct: Math.max(24, dynamicLoad) };
      }),
    [activeOrgId, complaints]
  );

  const wards = useMemo(() => MOCK_WARDS.filter((w) => w.orgId === activeOrgId), [activeOrgId]);
  const permits = useMemo(() => allPermits.filter((p) => p.orgId === activeOrgId), [allPermits, activeOrgId]);
  const auditLogs = useMemo(() => allAuditLogs.filter((a) => a.orgId === activeOrgId), [allAuditLogs, activeOrgId]);
  const jobs = useMemo(() => allJobs.filter((j) => j.orgId === activeOrgId), [allJobs, activeOrgId]);
  const orgSlaConfigs = useMemo(() => slaConfigs.filter((s) => s.orgId === activeOrgId), [slaConfigs, activeOrgId]);

  const selectedComplaint = useMemo(
    () => complaints.find((c) => c.id === selectedComplaintId) || null,
    [complaints, selectedComplaintId]
  );

  const createComplaint = useCallback(
    (payload) => {
      if (user?.role !== 'Resident') return null;
      const nextNum = 160 + allComplaints.length;
      const prefix = activeOrgId === 'org-harbor' ? 'HV' : 'CP';
      const ref = `${prefix}-2026-0${nextNum}`;
      const deadlineHours = payload.severity === 'Critical' ? 8 : payload.severity === 'High' ? 24 : 36;
      const now = new Date().toISOString();

      const newIssue = {
        id: `cmp-${Date.now()}`,
        orgId: activeOrgId,
        reference: ref,
        title: payload.title.trim(),
        description: payload.description.trim(),
        category: payload.category,
        severity: payload.severity,
        affectedArea: payload.affectedArea || 'Residential Block',
        ward: payload.ward,
        department: payload.department || payload.category,
        status: 'Submitted',
        assignedTo: '',
        reportedBy: user?.name || 'Resident',
        address: payload.address || payload.ward,
        lat: payload.lat ?? (activeOrgId === 'org-harbor' ? 13.0827 : 12.9716),
        lng: payload.lng ?? (activeOrgId === 'org-harbor' ? 80.2707 : 77.5946),
        createdAt: now,
        slaDeadline: new Date(Date.now() + deadlineHours * 3600000).toISOString(),
        version: 1,
        aiSuggestion: {
          suggestedCategory: payload.aiSuggestion?.suggestedCategory || payload.category,
          suggestedUrgency: payload.aiSuggestion?.suggestedUrgency || payload.severity,
          confidence: payload.aiSuggestion?.confidence || 90,
          approved: false,
          reviewedBy: null,
          model: 'civicpulse-classifier-v1',
        },
        duplicateCandidates: [],
        attachments: payload.attachmentName
          ? [{ name: payload.attachmentName, size: payload.attachmentSize || '1.1 MB', kind: 'Issue photo', uploadedBy: user?.name || 'Resident' }]
          : [],
        comments: [],
        history: [{ status: 'Submitted', actor: user?.name || 'Resident', note: 'Issue reported via CivicPulse portal', at: now }],
      };

      setAllComplaints((prev) => [newIssue, ...prev]);
      appendAudit({
        action: 'COMPLAINT_CREATED',
        entity: 'Complaint',
        entityRef: ref,
        oldValue: 'none',
        newValue: `Submitted (${payload.category} · ${payload.severity})`,
      });
      setAllJobs((prev) => [
        {
          id: `job-${Date.now()}`,
          orgId: activeOrgId,
          type: 'EMAIL_NOTIFICATION',
          target: `${ref} intake acknowledgement`,
          status: 'Sent',
          attempts: 1,
          maxAttempts: 3,
          idempotencyKey: `ntf-${ref}-ack-v1`,
          updatedAt: now,
        },
        ...prev,
      ]);
      showToast(`Created ${ref} — awaiting staff triage.`, 'success');
      return newIssue;
    },
    [allComplaints.length, activeOrgId, user, appendAudit, showToast, setAllComplaints]
  );

  // Supports optimistic locking check via expectedVersion
  const transitionStatus = useCallback(
    (id, nextStatus, note = '', expectedVersion = null) => {
      const target = latest.current.find((c) => c.id === id);
      if (!target) return { ok: false, reason: 'not_found' };
      if (!canTransition(user, target, nextStatus)) return { ok: false, reason: 'forbidden' };
      if (expectedVersion !== null && target.version !== expectedVersion) {
        return { ok: false, reason: 'conflict', currentVersion: target.version };
      }
      const now = new Date().toISOString();
      setAllComplaints((prev) =>
        prev.map((c) => {
          if (c.id !== id) return c;
          return {
            ...c,
            status: nextStatus,
            version: c.version + 1,
            history: [
              ...c.history,
              { status: nextStatus, actor: user?.name || 'Staff', note: note || `Moved to ${nextStatus}`, at: now },
            ],
          };
        })
      );
      appendAudit({
        action: 'STATUS_TRANSITION',
        entity: 'Complaint',
        entityRef: target.reference,
        oldValue: `${target.status} (v${target.version})`,
        newValue: `${nextStatus} (v${target.version + 1})`,
      });
      showToast(`${target.reference} moved to ${nextStatus}.`, 'success');
      return { ok: true };
    },
    [user, appendAudit, showToast, setAllComplaints]
  );

  const assignIssue = useCallback(
    (id, officerName, departmentName, reason = '') => {
      const target = latest.current.find((c) => c.id === id);
      const officer = users.find(
        (u) => u.name === officerName && u.role === 'Field Officer' && u.orgId === target?.orgId
      );
      const isReassign = Boolean(target?.assignedTo);
      if (
        user?.role !== 'Department Manager' || !target || !officer ||
        !['Triaged', 'Assigned', 'In Progress', 'Reopened'].includes(target.status) ||
        (isReassign && !reason.trim())
      ) {
        return false;
      }
      const now = new Date().toISOString();
      const nextStatus = ['Triaged', 'Reopened'].includes(target.status) ? 'Assigned' : target.status;
      const note = isReassign ? `Reassigned to ${officerName}: ${reason.trim()}` : `Assigned to ${officerName}`;
      setAllComplaints((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                assignedTo: officerName,
                department: departmentName || c.department,
                status: nextStatus,
                version: c.version + 1,
                history: [...c.history, { status: nextStatus, actor: user.name, note, at: now }],
              }
            : c
        )
      );
      appendAudit({
        action: 'ASSIGNMENT_CREATED',
        entity: 'Assignment',
        entityRef: target.reference,
        oldValue: target.assignedTo || 'Unassigned',
        newValue: isReassign ? `${officerName} (reason: ${reason.trim()})` : officerName,
      });
      showToast(`Assigned ${target.reference} to ${officerName}.`, 'info');
      return true;
    },
    [user, users, setAllComplaints, appendAudit, showToast]
  );

  const reviewAiSuggestion = useCallback(
    (id, approved, overrideCategory, overrideSeverity) => {
      const target = allComplaints.find((c) => c.id === id);
      if (!target || user?.role !== 'Department Manager') return;
      const now = new Date().toISOString();
      const finalCategory = approved ? target.aiSuggestion.suggestedCategory : overrideCategory || target.category;
      const finalSeverity = approved ? target.aiSuggestion.suggestedUrgency : overrideSeverity || target.severity;

      setAllComplaints((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                category: finalCategory,
                severity: finalSeverity,
                status: c.status === 'Submitted' ? 'Triaged' : c.status,
                version: c.version + 1,
                aiSuggestion: {
                  ...c.aiSuggestion,
                  approved: true,
                  reviewedBy: user?.name || 'Manager',
                  overridden: !approved,
                },
                history: [
                  ...c.history,
                  {
                    status: c.status === 'Submitted' ? 'Triaged' : c.status,
                    actor: user?.name || 'Manager',
                    note: approved
                      ? `AI suggestion approved (${finalCategory} · ${finalSeverity})`
                      : `AI suggestion overridden to ${finalCategory} · ${finalSeverity}`,
                    at: now,
                  },
                ],
              }
            : c
        )
      );
      appendAudit({
        action: approved ? 'AI_SUGGESTION_APPROVED' : 'AI_SUGGESTION_OVERRIDDEN',
        entity: 'Complaint',
        entityRef: target.reference,
        oldValue: `${target.category} · ${target.severity}`,
        newValue: `${finalCategory} · ${finalSeverity}`,
      });
      showToast(approved ? 'AI routing suggestion approved.' : 'Suggestion overridden by staff.', 'success');
    },
    [allComplaints, user, appendAudit, showToast, setAllComplaints]
  );

  const reviewDuplicate = useCallback(
    (id, candidateRef, decision) => {
      const target = allComplaints.find((c) => c.id === id);
      if (!target || user?.role !== 'Department Manager') return;
      setAllComplaints((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                version: c.version + 1,
                duplicateCandidates: c.duplicateCandidates.map((d) =>
                  d.reference === candidateRef ? { ...d, decision } : d
                ),
              }
            : c
        )
      );
      appendAudit({
        action: 'DUPLICATE_HUMAN_REVIEW',
        entity: 'Complaint',
        entityRef: target.reference,
        oldValue: `candidate=${candidateRef} (pending)`,
        newValue: decision === 'linked' ? `linked_to=${candidateRef} (preserved)` : `kept_separate=${candidateRef}`,
      });
      showToast(
        decision === 'linked'
          ? `Linked as duplicate of ${candidateRef} (both records retained).`
          : `Kept ${candidateRef} as a separate issue.`,
        'info'
      );
    },
    [allComplaints, user, appendAudit, showToast, setAllComplaints]
  );

  const addComment = useCallback(
    (id, text, attachment = null) => {
      const target = allComplaints.find((c) => c.id === id);
      if (!target) return;
      const now = new Date().toISOString();
      setAllComplaints((prev) =>
        prev.map((c) =>
          c.id === id
            ? {
                ...c,
                comments: [
                  ...c.comments,
                  {
                    id: `cmt-${Date.now()}`,
                    author: user?.name || 'User',
                    role: user?.role || 'Staff',
                    text,
                    createdAt: now,
                  },
                ],
                attachments: attachment ? [...c.attachments, attachment] : c.attachments,
              }
            : c
        )
      );
      showToast('Update posted to complaint timeline.', 'success');
    },
    [allComplaints, user, showToast, setAllComplaints]
  );

  const bumpRemoteVersion = useCallback((id) => {
    setAllComplaints((prev) =>
      prev.map((c) => (c.id === id ? { ...c, version: c.version + 1 } : c))
    );
  }, [setAllComplaints]);

  const reassignAllOverdue = useCallback(
    (officerName, note) => {
      if (user?.role !== 'Department Manager' || !note?.trim()) return 0;
      const overdueIds = complaints
        .filter((c) => ['Triaged', 'Assigned', 'In Progress', 'Reopened'].includes(c.status) && new Date(c.slaDeadline).getTime() < Date.now())
        .map((c) => c.id);

      if (overdueIds.length === 0) return 0;
      const now = new Date().toISOString();
      setAllComplaints((prev) =>
        prev.map((c) =>
          overdueIds.includes(c.id)
            ? {
                ...c,
                assignedTo: officerName,
                status: c.status === 'Triaged' || c.status === 'Reopened' ? 'Assigned' : c.status,
                version: c.version + 1,
                history: [
                  ...c.history,
                  { status: c.status === 'Triaged' || c.status === 'Reopened' ? 'Assigned' : c.status, actor: user?.name || 'Manager', note: note || `Escalated & reassigned to ${officerName}`, at: now },
                ],
              }
            : c
        )
      );
      appendAudit({
        action: 'BULK_OVERDUE_REASSIGN',
        entity: 'Assignment',
        entityRef: `${overdueIds.length} overdue cases`,
        oldValue: 'mixed/unassigned',
        newValue: `Reassigned to ${officerName}`,
      });
      showToast(`Reassigned ${overdueIds.length} overdue request${overdueIds.length > 1 ? 's' : ''} to ${officerName}.`, 'success');
      return overdueIds.length;
    },
    [complaints, user, appendAudit, showToast, setAllComplaints]
  );

  const retryJob = useCallback(
    (jobId) => {
      if (user?.role !== 'Administrator') return;
      setAllJobs((prev) =>
        prev.map((j) =>
          j.id === jobId
            ? { ...j, status: 'Sent', attempts: Math.min(j.maxAttempts, j.attempts + 1), updatedAt: new Date().toISOString() }
            : j
        )
      );
      const job = allJobs.find((j) => j.id === jobId);
      if (job) {
        appendAudit({
          action: 'JOB_RETRIED',
          entity: 'Notification',
          entityRef: job.idempotencyKey,
          oldValue: `status=${job.status}`,
          newValue: 'status=Sent (deduplicated)',
        });
      }
      showToast('Background job retried safely (no duplicate sent).', 'success');
    },
    [allJobs, user, appendAudit, showToast]
  );

  const updateSlaTarget = useCallback(
    (slaId, targetHours) => {
      if (user?.role !== 'Administrator') return;
      const before = slaConfigs.find((s) => s.id === slaId);
      appendAudit({ action: 'SLA_CHANGED', entity: 'SLAConfiguration', entityRef: before?.category || slaId, oldValue: `${before?.targetHours}h`, newValue: `${targetHours}h` });
      setSlaConfigs((prev) =>
        prev.map((s) => (s.id === slaId ? { ...s, targetHours: Number(targetHours) || s.targetHours } : s))
      );
      showToast('SLA target updated.', 'success');
    },
    [user, slaConfigs, appendAudit, showToast]
  );

  const createPermit = useCallback(
    (payload) => {
      if (user?.role !== 'Department Manager') return;
      const ref = `PRM-2026-0${45 + allPermits.length}`;
      setAllPermits((prev) => [
        { id: `prm-${Date.now()}`, orgId: activeOrgId, reference: ref, ...payload },
        ...prev,
      ]);
      showToast(`Permit ${ref} created.`, 'success');
    },
    [allPermits.length, activeOrgId, user, showToast]
  );

  return (
    <DataContext.Provider
      value={{
        complaints,
        departments,
        wards,
        permits,
        auditLogs,
        jobs,
        slaConfigs: orgSlaConfigs,
        selectedComplaint,
        selectedComplaintId,
        setSelectedComplaintId,
        createComplaint,
        transitionStatus,
        assignIssue,
        reviewAiSuggestion,
        reviewDuplicate,
        addComment,
        bumpRemoteVersion,
        reassignAllOverdue,
        retryJob,
        updateSlaTarget,
        createPermit,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
