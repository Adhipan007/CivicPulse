import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useData } from '../../context/DataContext';
import { useOffline } from '../../context/OfflineContext';
import { ReassignModal } from '../../components/ReassignModal';
import { isOverdue } from '../../utils/workflow';
import type { AuthValue, Complaint, DataValue, IssueStatus, User } from '../../types';
import { Hero, IssueList, Panel } from './shared';
import { Card, Cards } from './cards';
import {
  Activity, AlertTriangle, Building2, CheckCircle2, ClipboardList, Clock, Eye, Gauge, History,
  Network, RefreshCw, ShieldCheck, Users,
} from 'lucide-react';
import { getStatusCounts } from '../../utils/workflow';
import { formatRelativeTime } from '../../utils/priority';

interface ViewProps { user: User; issues: Complaint[]; open: (id: string) => void }

const STEPS: IssueStatus[] = ['Submitted', 'Triaged', 'Assigned', 'In Progress', 'Resolved', 'Verified'];
const grid = 'grid grid-cols-1 gap-4 lg:grid-cols-2';

const countBy = (values: string[]) =>
  Object.entries(values.reduce<Record<string, number>>((all, v) => ({ ...all, [v]: (all[v] ?? 0) + 1 }), {}))
    .map(([label, value]) => ({ label, value }));

const OPEN = (c: Complaint) => !['Resolved', 'Verified'].includes(c.status);

function Resident({ user, issues, open, onReport }: ViewProps & { onReport?: () => void }) {
  const count = (s: IssueStatus) => issues.filter((c) => c.status === s).length;
  return (
    <>
      <Hero title={`Hello, ${user.name}`} text="Report a problem in your area and follow it until it is fixed.">
        <button type="button" className="btn-secondary" onClick={onReport}>Report an issue</button>
      </Hero>
      <Cards>
        <Card title="My Issues" icon={ClipboardList} value={issues.length} empty="You have not reported anything yet." />
        <Card title="In Progress" icon={Clock} value={count('In Progress')} empty="Nothing is being worked on." />
        <Card title="Resolved" icon={CheckCircle2} value={count('Resolved')} empty="Nothing waiting for verification." />
        <Card title="Verified" icon={ShieldCheck} value={count('Verified')} empty="No verified repairs yet." />
      </Cards>
      <Panel title="My issues" hint="Only the issues you reported">
        {issues.length === 0 && <p className="card-meta">You have not reported any issues yet.</p>}
        {issues.map((c) => {
          const at = c.status === 'Reopened' ? 3 : STEPS.indexOf(c.status);
          return (
            <button key={c.id} type="button" onClick={() => open(c.id)} className="flex w-full cursor-pointer flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-left transition hover:-translate-y-0.5 hover:shadow-md">
              <span className="text-sm font-bold text-slate-800">{c.title}</span>
              <span className="card-meta">{c.reference} · {c.status}</span>
              <span className="flex gap-1.5" aria-label={`Progress: ${c.status}`}>
                {STEPS.map((step, i) => (
                  <span key={step} className="flex flex-1 flex-col gap-1">
                    <span className={`h-1.5 rounded-full ${i <= at ? 'bg-[var(--accent)]' : 'bg-slate-200'}`} />
                    <span className="hidden text-[10px] text-slate-500 sm:block">{step}</span>
                  </span>
                ))}
              </span>
            </button>
          );
        })}
      </Panel>
    </>
  );
}

function Officer({ user, issues, open }: ViewProps) {
  const navigate = useNavigate();
  const { queue } = useOffline() as unknown as { queue: unknown[] };
  const todo = issues.filter((c) => ['Assigned', 'In Progress', 'Reopened'].includes(c.status));
  const done = issues.filter((c) => ['Resolved', 'Verified'].includes(c.status));
  return (
    <>
      <Hero title={`Field work, ${user.name}`} text={todo[0] ? `Next task: ${todo[0].title}, ${todo[0].address}` : 'You have no open tasks.'}>
        {todo[0] && <button type="button" className="btn-secondary" onClick={() => open(todo[0].id)}>Open next task</button>}
      </Hero>
      <Cards>
        <Card title="Assigned" icon={ClipboardList} value={issues.filter((c) => c.status === 'Assigned' || c.status === 'Reopened').length} empty="Nothing waiting to be started." />
        <Card title="In Progress" icon={Clock} value={issues.filter((c) => c.status === 'In Progress').length} empty="No task in progress." />
        <Card title="Completed" icon={CheckCircle2} value={done.length} empty="No completed tasks yet." />
        <Card title="Offline Queue" icon={RefreshCw} value={queue.length} empty="Nothing waiting to sync." />
      </Cards>
      <div className={grid}>
        <Panel title="My tasks" hint="Assigned to you, highest priority first">
          <IssueList issues={todo} empty="Nothing assigned to you." onOpen={open} />
        </Panel>
        <Panel title="Completed work" hint="Waiting for or passed manager verification">
          <IssueList issues={done} empty="No completed tasks yet." onOpen={open} />
        </Panel>
      </div>
      <Panel title="Offline queue" hint={queue.length ? `${queue.length} update(s) waiting to sync` : 'Nothing waiting to sync'}>
        <button type="button" className="btn-secondary self-start" onClick={() => navigate('/inspections')}>Open queue</button>
      </Panel>
    </>
  );
}

function Manager({ user, issues, open }: ViewProps) {
  const { users } = useAuth() as unknown as AuthValue;
  const [reassign, setReassign] = useState(false);
  const overdue = issues.filter(isOverdue);
  const escalatable = overdue.filter((c) => !['Submitted'].includes(c.status));
  const officers = users.filter((u: User) => u.orgId === user.orgId && u.role === 'Field Officer');
  const counts = getStatusCounts(issues);
  const stillOpen = issues.filter(OPEN);
  const dueSoon = stillOpen.filter((c) => !isOverdue(c) && new Date(c.slaDeadline).getTime() - Date.now() < 86400000);
  const submitted = issues.filter((c) => c.status === 'Submitted');
  const timeline = (issues as (Complaint & { history?: { status: string; at: string }[] })[])
    .flatMap((c) => (c.history ?? []).map((h) => ({ ...h, reference: c.reference })))
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, 5);
  return (
    <>
      <Hero title={`Operations desk, ${user.name}`} text="Review new reports, assign officers, then verify their completed work." />
      <Cards>
        <Card title="Active" icon={Activity} value={counts.active} empty="No active issues." />
        <Card title="Resolved" icon={CheckCircle2} value={counts.resolved} empty="No resolved issues." />
        <Card title="In Review" icon={Eye} value={counts.inReview} empty="Nothing in review." />
        <Card title="Overdue" icon={AlertTriangle} value={counts.overdue} empty="Nothing is past its deadline." />
        <Card title="SLA Summary" icon={Gauge} empty="No open issues to measure."
          rows={stillOpen.length ? [
            { label: 'Within deadline', value: stillOpen.length - overdue.length },
            { label: 'Due in 24 hours', value: dueSoon.length },
            { label: 'Past deadline', value: overdue.length },
          ] : []} />
        <Card title="Department Load" icon={Network} empty="No open issues in any department."
          rows={countBy(stillOpen.map((c) => (c as Complaint & { department?: string }).department ?? c.category))} />
        <Card title="Activity Timeline" icon={History} empty="No activity yet."
          rows={timeline.map((t) => ({ label: `${t.reference} ${t.status}`, value: formatRelativeTime(t.at) }))} />
        <Card title="Triage Summary" icon={ClipboardList} empty="No reports waiting for triage."
          rows={submitted.length ? [
            { label: 'Waiting for triage', value: submitted.length },
            ...countBy(submitted.map((c) => c.category)),
          ] : []} />
      </Cards>
      <div className={grid}>
        <Panel title="1. Review and triage" hint="New reports from residents">
          <IssueList issues={issues.filter((c) => c.status === 'Submitted')} empty="No new reports." onOpen={open} />
        </Panel>
        <Panel title="2. Assign an officer" hint="Triaged or reopened issues">
          <IssueList issues={issues.filter((c) => c.status === 'Triaged' || c.status === 'Reopened')} empty="Nothing waiting for assignment." onOpen={open} />
        </Panel>
        <Panel title="3. Verify completed work" hint="Resolved by officers">
          <IssueList issues={issues.filter((c) => c.status === 'Resolved')} empty="Nothing to verify." onOpen={open} />
        </Panel>
        <Panel title="Past deadline" hint="Escalations">
          <IssueList issues={overdue} empty="All open issues are within their deadline." onOpen={open} />
          {escalatable.length > 0 && <button type="button" className="btn-secondary self-start" onClick={() => setReassign(true)}>Reassign these</button>}
        </Panel>
      </div>
      <Panel title="Officer workload" hint="Open tasks held by each field officer">
        {officers.map((o: User) => (
          <div key={o.id} className="flex justify-between gap-3 border-b border-slate-100 py-2 text-sm">
            <span><strong>{o.name}</strong> <span className="card-meta">{o.department}</span></span>
            <span>{issues.filter((c) => c.assignedTo === o.name && !['Resolved', 'Verified'].includes(c.status)).length} open</span>
          </div>
        ))}
      </Panel>
      <ReassignModal open={reassign} onClose={() => setReassign(false)} overdueCount={escalatable.length} />
    </>
  );
}

function Admin({ user }: ViewProps) {
  const navigate = useNavigate();
  const { organisations, users, activeOrg } = useAuth() as unknown as AuthValue;
  const { departments, auditLogs } = useData() as unknown as DataValue;
  const staff: User[] = users.filter((u: User) => u.orgId === activeOrg.id);
  const card = 'flex justify-between gap-3 border-b border-slate-100 py-2 text-sm';
  return (
    <>
      <Hero title={`Administration, ${user.name}`} text={`Organisations, people, departments and audit for ${activeOrg.name}.`}>
        <button type="button" className="btn-secondary" onClick={() => navigate('/users')}>Manage users</button>
      </Hero>
      <Cards>
        <Card title="Organisations" icon={Building2} value={organisations.length} empty="No organisations yet." />
        <Card title="Users" icon={Users} value={staff.length} rows={countBy(staff.map((u) => u.role))} empty="No users in this organisation." />
        <Card title="Departments" icon={Network} value={departments.length} empty="No departments yet." />
        <Card title="Recent Activity" icon={History} empty="No activity recorded."
          rows={auditLogs.slice(0, 4).map((a) => ({ label: a.actor, value: a.action.replaceAll('_', ' ').toLowerCase() }))} />
      </Cards>
      <div className={grid}>
        <Panel title="Organisations">
          {organisations.map((o: { id: string; name: string; shortCode: string }) => (
            <div key={o.id} className={card}><strong>{o.name}</strong><span className="card-meta">{o.shortCode}</span></div>
          ))}
        </Panel>
        <Panel title="People" hint="In this organisation">
          {staff.map((u) => <div key={u.id} className={card}><strong>{u.name}</strong><span className="card-meta">{u.role}</span></div>)}
        </Panel>
        <Panel title="Departments">
          {departments.map((d: { id: string; name: string; lead: string }) => (
            <div key={d.id} className={card}><strong>{d.name}</strong><span className="card-meta">{d.lead}</span></div>
          ))}
        </Panel>
        <Panel title="Recent system activity" hint="Read-only">
          {auditLogs.slice(0, 6).map((a: { id: string; actor: string; action: string; entityRef: string }) => (
            <div key={a.id} className={card}><span><strong>{a.actor}</strong> {a.action.replaceAll('_', ' ').toLowerCase()}</span><span className="card-meta">{a.entityRef}</span></div>
          ))}
        </Panel>
      </div>
    </>
  );
}

export function DashboardPage({ onReport }: { onReport?: () => void }) {
  const { user } = useAuth() as unknown as AuthValue;
  const { complaints, setSelectedComplaintId } = useData() as unknown as DataValue;
  const props: ViewProps = { user, issues: complaints, open: setSelectedComplaintId };
  return (
    <div className="flex flex-col gap-4">
      {user.role === 'Resident' && <Resident {...props} onReport={onReport} />}
      {user.role === 'Field Officer' && <Officer {...props} />}
      {user.role === 'Department Manager' && <Manager {...props} />}
      {user.role === 'Administrator' && <Admin {...props} />}
    </div>
  );
}
