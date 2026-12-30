import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { LogOut, X } from 'lucide-react';
import { Logo } from './Logo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { ROLE_SECTIONS } from '../utils/access';
import type { AuthValue } from '../types';

export function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { user, organisations, activeOrg, isAdmin, switchOrg, logout } = useAuth() as unknown as AuthValue & {
    isAdmin: boolean; switchOrg: (id: string) => void; logout: () => void;
  };
  const { showToast } = useToast() as unknown as { showToast: (m: string, t: string) => void };
  const navigate = useNavigate();
  const { pathname, search } = useLocation();
  const here = pathname + (search.includes('view=map') ? '?view=map' : '');

  const sections = ROLE_SECTIONS[user.role];
  const current = sections.find((s) => s.items.some((i) => i.to === here)) ?? sections[0];
  const [picked, setPicked] = useState<string | null>(null);
  const shown = sections.find((s) => s.label === picked) ?? current;

  useEffect(() => { setPicked(null); onClose(); }, [here]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <>
      {open && <div className="nav-backdrop" onClick={onClose} aria-hidden="true" />}
      <aside className={`side ${open ? 'is-open' : ''}`} aria-label="Primary navigation">
        <div className="rail">
          {sections.map(({ label, icon: Icon }) => (
            <button key={label} type="button" title={label} aria-pressed={shown.label === label}
              className={`rail-btn ${shown.label === label ? 'is-active' : ''}`} onClick={() => setPicked(label)}>
              <Icon size={19} aria-hidden="true" />
              <span className="sr-only">{label}</span>
            </button>
          ))}
          <button type="button" className="rail-btn mt-auto" title="Sign out" aria-label="Sign out"
            onClick={() => { logout(); navigate('/login'); }}>
            <LogOut size={18} />
          </button>
        </div>

        <div className="side-column">
          <div className="flex items-center justify-between gap-2">
            <Logo size={26} />
            <button type="button" className="side-close" aria-label="Close menu" onClick={onClose}><X size={18} /></button>
          </div>

          <div className="org-pill">
            <span className="org-pill-label">{isAdmin ? 'Active Organisation' : 'Your Organisation'}</span>
            {isAdmin ? (
              <select className="org-switch-select" value={activeOrg.id} aria-label="Switch organisation"
                onChange={(e) => { switchOrg(e.target.value); showToast('Switched organisation context.', 'info'); }}>
                {organisations.map((org) => <option key={org.id} value={org.id}>{org.name}</option>)}
              </select>
            ) : (
              <span className="org-pill-name" title={activeOrg.name}>{activeOrg.name}</span>
            )}
          </div>

          <nav className="sidebar-nav" aria-label={shown.label}>
            <span className="org-pill-label px-2">{shown.label}</span>
            {shown.items.map(({ to, label, icon: Icon }) => (
              <Link key={to} to={to} onClick={onClose} aria-current={to === here ? 'page' : undefined}
                className={`nav-item ${to === here ? 'is-active' : ''}`}>
                <span className="nav-item-left"><Icon size={16} aria-hidden="true" /><span>{label}</span></span>
              </Link>
            ))}
          </nav>

          <div className="user-chip">
            <div className="user-chip-top">
              <div className="user-avatar">{user.initials || 'CP'}</div>
              <div className="user-info">
                <div className="user-name">{user.name}</div>
                <div className="user-role">{user.role}</div>
              </div>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
