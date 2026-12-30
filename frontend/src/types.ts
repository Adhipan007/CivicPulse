export type Role = 'Administrator' | 'Resident' | 'Department Manager' | 'Field Officer';

export type IssueStatus =
  | 'Submitted' | 'Triaged' | 'Assigned' | 'In Progress' | 'Resolved' | 'Verified' | 'Reopened';

export interface User {
  id: string;
  orgId: string;
  name: string;
  role: Role;
  department?: string;
  initials?: string;
  email?: string;
  phone?: string;
  active?: boolean;
}

export interface Complaint {
  id: string;
  orgId: string;
  reference: string;
  title: string;
  category: string;
  ward: string;
  address: string;
  status: IssueStatus;
  assignedTo: string;
  reportedBy: string;
  slaDeadline: string;
  priorityScore: number;
  priorityMeta: { level: string; label: string };
}

export interface Organisation { id: string; name: string; shortCode: string; city?: string; region?: string }
export interface AuthValue { user: User; users: User[]; organisations: Organisation[]; activeOrg: Organisation }
export interface DataValue {
  complaints: Complaint[];
  departments: { id: string; name: string; lead: string }[];
  auditLogs: { id: string; actor: string; action: string; entityRef: string }[];
  setSelectedComplaintId: (id: string) => void;
}
