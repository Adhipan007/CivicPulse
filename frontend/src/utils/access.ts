import {
  LayoutDashboard, ClipboardList, ClipboardCheck, Building2, BarChart3,
  ShieldCheck, Settings, FileBadge2, Map, Network, Users, UserPlus, RefreshCw, type LucideIcon,
} from 'lucide-react';
import type { Complaint, Role, User } from '../types';

export interface NavItem { to: string; label: string; icon: LucideIcon }
export interface NavSection { label: string; icon: LucideIcon; items: NavItem[] }

const item = (to: string, label: string, icon: LucideIcon): NavItem => ({ to, label, icon });
const section = (label: string, icon: LucideIcon, ...items: NavItem[]): NavSection => ({ label, icon, items });
const home = item('/dashboard', 'Dashboard', LayoutDashboard);
const reports = item('/reports', 'Reports', BarChart3);

// Only pages that exist are listed. Add an item here when its page is built.
export const ROLE_SECTIONS: Record<Role, NavSection[]> = {
  Administrator: [
    section('Overview', LayoutDashboard, home, reports),
    section('Organisations', Building2, item('/organisations', 'Organisations', Building2), item('/departments', 'Departments', Network)),
    section('People', Users, item('/users', 'Users', Users), item('/staff', 'Staff', UserPlus)),
    section('System', Settings, item('/audit-log', 'Audit Logs', ShieldCheck), item('/settings', 'Settings', Settings)),
  ],
  'Department Manager': [
    section('Overview', LayoutDashboard, home, reports, item('/permits', 'Permits', FileBadge2)),
    section('Issues', ClipboardList, item('/requests', 'All Issues', ClipboardList)),
    section('Team', Users, item('/departments', 'Departments', Network)),
  ],
  'Field Officer': [
    section('Overview', LayoutDashboard, home),
    section('Tasks', ClipboardCheck, item('/requests', 'My Tasks', ClipboardCheck), item('/requests?view=map', 'Map', Map)),
    section('Sync', RefreshCw, item('/inspections', 'Offline Queue', RefreshCw)),
  ],
  Resident: [
    section('Overview', LayoutDashboard, home),
    section('Issues', ClipboardList, item('/requests', 'My Issues', ClipboardList)),
  ],
};

export const ROLE_NAV = Object.fromEntries(
  Object.entries(ROLE_SECTIONS).map(([role, sections]) => [role, sections.flatMap((s) => s.items)]),
) as Record<Role, NavItem[]>;

export function canVisit(role: Role, path: string): boolean {
  return (ROLE_NAV[role] ?? []).some((i) => i.to.split('?')[0] === path);
}

// UI scoping only. Spring Boot must enforce the same rules on the server.
export function scopeForRole<T extends Pick<Complaint, 'reportedBy' | 'assignedTo'>>(
  user: User | null, complaints: T[],
): T[] {
  if (!user) return [];
  if (user.role === 'Resident') return complaints.filter((c) => c.reportedBy === user.name);
  if (user.role === 'Field Officer') return complaints.filter((c) => c.assignedTo === user.name);
  return complaints;
}
