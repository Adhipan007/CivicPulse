import { cloneElement, useEffect, useState } from 'react';
import {
  Search,
  Download,
  Plus,
  Menu,
  WifiOff,
} from 'lucide-react';
import { Sidebar } from './Sidebar';
import { CommandPalette } from './CommandPalette';
import { NewRequestModal } from './NewRequestModal';
import { IssueDetailDrawer } from './IssueDetailDrawer';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useOffline } from '../context/OfflineContext';
import { useToast } from '../context/ToastContext';
import { exportComplaintsToCsv } from '../utils/csvExport';

export function AppShell({ children }) {
  const { user, activeOrg } = useAuth();
  const { complaints } = useData();
  const { isOffline, queue, toggleOffline } = useOffline();
  const { showToast } = useToast();

  const [paletteOpen, setPaletteOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [newReqOpen, setNewReqOpen] = useState(false);

  const role = user?.role;
  const canReport = role === 'Resident';
  const canExport = role === 'Department Manager' || role === 'Administrator';

  useEffect(() => {
    const onKeyDown = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleExport = () => {
    exportComplaintsToCsv(complaints, `${activeOrg.shortCode.toLowerCase()}-civicpulse-requests.csv`);
    showToast(`Exported ${complaints.length} records to CSV.`, 'success');
  };

  return (
    <div className="app-canvas" data-role={role}>
      <div className="app-shell">
        <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

        <div className="main-area">
          <header className="topbar">
            <button type="button" className="menu-toggle" aria-label="Open menu" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}>
              <Menu size={20} />
            </button>
            <button
              type="button"
              className="cmd-search"
              onClick={() => setPaletteOpen(true)}
              aria-label="Open command search"
            >
              <Search size={15} />
              <span className="cmd-search-text">Search issues…</span>
              <span className="kbd-badge">⌘K</span>
            </button>

            <div className="topbar-actions">
              {role === 'Field Officer' && (
              <button
                type="button"
                className={`sync-badge ${isOffline ? 'is-offline' : ''}`}
                onClick={() => {
                  toggleOffline();
                  showToast(
                    !isOffline
                      ? 'Switched to Offline mode. Updates queue safely.'
                      : 'Back online! Visit Inspections to sync queued items.',
                    !isOffline ? 'warning' : 'success'
                  );
                }}
                title="Toggle live/offline sync mode for testing"
              >
                {isOffline ? <WifiOff size={13} /> : <span className="sync-dot" aria-hidden="true" />}
                <span>{isOffline ? `Offline (${queue.length})` : 'Live sync'}</span>
              </button>
              )}

              {canExport && (
                <button type="button" className="btn-secondary" onClick={handleExport}>
                  <Download size={14} />
                  <span>Export</span>
                </button>
              )}
              {canReport && (
                <button type="button" className="btn-primary" onClick={() => setNewReqOpen(true)}>
                  <Plus size={15} />
                  <span>Report issue</span>
                </button>
              )}
            </div>
          </header>

          <main className="page-content">{typeof children === 'function' ? children() : cloneElement(children, { onReport: () => setNewReqOpen(true) })}</main>
        </div>
      </div>

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
        onNewRequest={() => setNewReqOpen(true)}
        onExport={handleExport}
        canReport={canReport}
        canExport={canExport}
      />
      <NewRequestModal open={newReqOpen && canReport} onClose={() => setNewReqOpen(false)} />
      <IssueDetailDrawer />
    </div>
  );
}
