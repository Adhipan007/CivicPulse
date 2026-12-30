// CivicPulse Workflow State Machine
// Exact assignment lifecycle: Submitted -> Triaged -> Assigned -> In Progress -> Resolved -> Verified | Reopened

export const WORKFLOW_STATES = [
  'Submitted',
  'Triaged',
  'Assigned',
  'In Progress',
  'Resolved',
  'Verified',
  'Reopened',
];

export const ALLOWED_TRANSITIONS = {
  Submitted: ['Triaged'],
  Triaged: ['Assigned'],
  Assigned: ['In Progress'],
  'In Progress': ['Resolved'],
  Resolved: ['Verified', 'Reopened'],
  Verified: [],
  Reopened: ['Assigned', 'In Progress'],
};

export function isOverdue(complaint) {
  if (!complaint || complaint.status === 'Resolved' || complaint.status === 'Verified') {
    return false;
  }
  return new Date(complaint.slaDeadline).getTime() < Date.now();
}

// Maps granular workflow state + SLA state to the 4 dashboard status boxes & pills
export function getDisplayStatus(complaint) {
  if (isOverdue(complaint)) {
    return { key: 'Overdue', label: 'Overdue', tone: 'red' };
  }
  switch (complaint.status) {
    case 'Resolved':
    case 'Verified':
      return { key: 'Resolved', label: complaint.status, tone: 'emerald' };
    case 'Submitted':
    case 'Triaged':
    case 'Reopened':
      return { key: 'In Review', label: complaint.status, tone: 'amber' };
    case 'Assigned':
    case 'In Progress':
    default:
      return { key: 'Active', label: complaint.status, tone: 'teal' };
  }
}

export function getStatusCounts(complaints) {
  return complaints.reduce(
    (acc, item) => {
      const display = getDisplayStatus(item);
      if (display.key === 'Active') acc.active += 1;
      else if (display.key === 'Resolved') acc.resolved += 1;
      else if (display.key === 'In Review') acc.inReview += 1;
      else if (display.key === 'Overdue') acc.overdue += 1;
      return acc;
    },
    { active: 0, resolved: 0, inReview: 0, overdue: 0 }
  );
}

// Who may press which status button. "Assigned" is never a button:
// it only happens through the manager's officer assignment.
export function canTransition(user, complaint, toStatus) {
  if (!user || !complaint || toStatus === 'Assigned') return false;
  if (!(ALLOWED_TRANSITIONS[complaint.status] || []).includes(toStatus)) return false;
  if (user.role === 'Department Manager') {
    if (toStatus === 'Triaged') return true;
    return ['Verified', 'Reopened'].includes(toStatus) && complaint.assignedTo !== user.name;
  }
  if (user.role === 'Field Officer') {
    return complaint.assignedTo === user.name && ['In Progress', 'Resolved'].includes(toStatus);
  }
  return false;
}
