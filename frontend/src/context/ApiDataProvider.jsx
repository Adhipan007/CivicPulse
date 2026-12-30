import { useCallback, useEffect, useMemo, useState } from 'react';
import { civicApi } from '../api/services';
import { calculatePriority } from '../utils/priority';
import { useAuth } from './AuthContext';
import { useToast } from './ToastContext';

const OPEN = (c) => !['Resolved', 'Verified'].includes(c.status);

/** The same values as the demo provider, loaded from the Spring Boot backend. */
export function ApiDataProvider({ context: DataContext, children }) {
  const { user, users, activeOrgId } = useAuth();
  const { showToast } = useToast();
  const [allComplaints, setComplaints] = useState([]);
  const [allDepartments, setDepartments] = useState([]);
  const [allAuditLogs, setAuditLogs] = useState([]);
  const [selectedComplaintId, setSelectedComplaintId] = useState(null);
  const ready = Boolean(user && !user.mustChangePassword);

  const reload = useCallback(async () => {
    if (!ready) {
      setComplaints([]);
      setDepartments([]);
      setAuditLogs([]);
      return;
    }
    try {
      const [complaints, departments, logs] = await Promise.all([
        civicApi.listComplaints(),
        civicApi.listDepartments(),
        user.role === 'Administrator' ? civicApi.listAuditLogs() : [],
      ]);
      setComplaints(complaints);
      setDepartments(departments);
      setAuditLogs(logs);
    } catch (err) {
      if (err.status !== 401) showToast('Could not load data from the backend.', 'warning');
    }
  }, [ready, user?.id, user?.role]); // eslint-disable-line react-hooks/exhaustive-deps

  // Load now, then keep up with changes made by other people.
  useEffect(() => {
    reload();
    const timer = window.setInterval(reload, 20000);
    window.addEventListener('focus', reload);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', reload);
    };
  }, [reload]);

  const complaints = useMemo(
    () => allComplaints
      .filter((c) => c.orgId === activeOrgId)
      .map((c) => {
        const p = calculatePriority(c);
        return { ...c, priorityScore: p.score, priorityMeta: p };
      })
      .sort((a, b) => b.priorityScore - a.priorityScore),
    [allComplaints, activeOrgId]
  );

  const departments = useMemo(
    () => allDepartments.filter((d) => d.orgId === activeOrgId).map((d) => {
      const activeCount = complaints.filter((c) => c.department === d.name && OPEN(c)).length;
      return {
        ...d,
        activeCount,
        loadPct: d.capacity ? Math.min(100, Math.round((activeCount / d.capacity) * 100)) : 0,
        slaHours: 36,
        color: '#1E2A44',
      };
    }),
    [allDepartments, activeOrgId, complaints]
  );

  const auditLogs = useMemo(() => allAuditLogs.filter((a) => a.orgId === activeOrgId), [allAuditLogs, activeOrgId]);

  /** Sends one change, reports the result and reloads. */
  const run = useCallback(async (request, success) => {
    try {
      const result = await request();
      await reload();
      if (success) showToast(success, 'success');
      return { ok: true, result };
    } catch (err) {
      await reload();
      showToast(err.status && err.status < 500 ? err.message : 'Backend not connected. Nothing was saved.', 'warning');
      return { ok: false, reason: err.status === 409 ? 'conflict' : 'error' };
    }
  }, [reload, showToast]);

  const find = useCallback((id) => allComplaints.find((c) => c.id === id), [allComplaints]);

  const createComplaint = useCallback(async (payload) => {
    const { title, description, category, severity, affectedArea, ward, address, lat, lng } = payload;
    const res = await run(
      () => civicApi.createComplaint({ title, description, category, severity, affectedArea, ward, address, lat, lng }),
      'Issue submitted. It is waiting for triage.'
    );
    return res.ok ? res.result : null;
  }, [run]);

  const transitionStatus = useCallback(
    (id, status, note = '', version = null) =>
      run(() => civicApi.transitionComplaint(id, { status, note }, version ?? find(id)?.version), `Moved to ${status}.`),
    [run, find]
  );

  const officerId = useCallback(
    (name, orgId) => users.find((u) => u.name === name && u.role === 'Field Officer' && u.orgId === orgId)?.id,
    [users]
  );

  const assignIssue = useCallback(async (id, officerName, _department, reason = '') => {
    const target = find(id);
    const res = await run(
      () => civicApi.assignComplaint(id, { officerId: officerId(officerName, target?.orgId), reason }, target?.version),
      `Assigned to ${officerName}.`
    );
    return res.ok;
  }, [find, officerId, run]);

  const reassignAllOverdue = useCallback(async (officerName, note) => {
    const overdue = complaints.filter((c) =>
      ['Triaged', 'Assigned', 'In Progress', 'Reopened'].includes(c.status)
      && new Date(c.slaDeadline).getTime() < Date.now() && c.assignedTo !== officerName);
    let done = 0;
    for (const c of overdue) {
      const res = await run(() => civicApi.assignComplaint(c.id, { officerId: officerId(officerName, c.orgId), reason: note }, c.version));
      if (res.ok) done += 1;
    }
    showToast(`Reassigned ${done} of ${overdue.length} overdue issues.`, done === overdue.length ? 'success' : 'warning');
    return done;
  }, [complaints, officerId, run, showToast]);

  const addComment = useCallback((id, text) => run(() => civicApi.addComment(id, { text }), 'Note added.'), [run]);

  const notAvailable = useCallback(() => showToast('This feature is not in the backend yet.', 'info'), [showToast]);

  const selectedComplaint = complaints.find((c) => c.id === selectedComplaintId) || null;

  return (
    <DataContext.Provider
      value={{
        complaints, departments, auditLogs,
        wards: [], permits: [], jobs: [], slaConfigs: [],
        selectedComplaint, selectedComplaintId, setSelectedComplaintId,
        createComplaint, transitionStatus, assignIssue, reassignAllOverdue, addComment,
        reviewAiSuggestion: notAvailable, reviewDuplicate: notAvailable, bumpRemoteVersion: reload,
        retryJob: notAvailable, updateSlaTarget: notAvailable, createPermit: notAvailable,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}
