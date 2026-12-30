import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { OfflineProvider } from './context/OfflineContext';
import { DataProvider } from './context/DataContext';
import { AppShell } from './components/AppShell';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ChangePasswordPage } from './pages/ChangePasswordPage';
import { DashboardPage } from './pages/dashboards/DashboardPage';
import { canVisit } from './utils/access';
import { RequestsPage } from './pages/RequestsPage';
import { PermitsPage } from './pages/PermitsPage';
import { InspectionsPage } from './pages/InspectionsPage';
import { DepartmentsPage } from './pages/DepartmentsPage';
import { ReportsPage } from './pages/ReportsPage';
import { AuditLogPage } from './pages/AuditLogPage';
import { SettingsPage } from './pages/SettingsPage';
import { OrganisationsPage } from './pages/admin/OrganisationsPage';
import { AdminDepartmentsPage } from './pages/admin/AdminDepartmentsPage';
import { UsersPage } from './pages/admin/UsersPage';
import { StaffPage } from './pages/admin/StaffPage';

function ProtectedShell({ children }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  if (!user) return <Navigate to="/login" replace />;
  if (user.mustChangePassword) return <Navigate to="/change-password" replace />;
  if (!canVisit(user.role, pathname)) return <Navigate to="/dashboard" replace />;
  return <AppShell>{children}</AppShell>;
}

// Remount when the query changes so "My Tasks" and "Map" switch views.
function Requests(props) {
  const { search } = useLocation();
  return <RequestsPage key={search} {...props} />;
}

// Administrators manage departments; managers keep the capacity view.
function Departments() {
  const { user } = useAuth();
  return user.role === 'Administrator' ? <AdminDepartmentsPage /> : <DepartmentsPage />;
}

function TemporaryPassword() {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return user.mustChangePassword ? <ChangePasswordPage /> : <Navigate to="/dashboard" replace />;
}

function PublicOnly({ children }) {
  const { user } = useAuth();
  if (user) return <Navigate to="/dashboard" replace />;
  return children;
}

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <OfflineProvider>
          <DataProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/login" element={<PublicOnly><LoginPage /></PublicOnly>} />
                <Route path="/register" element={<PublicOnly><RegisterPage /></PublicOnly>} />

                <Route path="/change-password" element={<TemporaryPassword />} />
                <Route path="/dashboard" element={<ProtectedShell><DashboardPage /></ProtectedShell>} />
                <Route path="/requests" element={<ProtectedShell><Requests /></ProtectedShell>} />
                <Route path="/permits" element={<ProtectedShell><PermitsPage /></ProtectedShell>} />
                <Route path="/inspections" element={<ProtectedShell><InspectionsPage /></ProtectedShell>} />
                <Route path="/departments" element={<ProtectedShell><Departments /></ProtectedShell>} />
                <Route path="/organisations" element={<ProtectedShell><OrganisationsPage /></ProtectedShell>} />
                <Route path="/users" element={<ProtectedShell><UsersPage /></ProtectedShell>} />
                <Route path="/staff" element={<ProtectedShell><StaffPage /></ProtectedShell>} />
                <Route path="/reports" element={<ProtectedShell><ReportsPage /></ProtectedShell>} />
                <Route path="/audit-log" element={<ProtectedShell><AuditLogPage /></ProtectedShell>} />
                <Route path="/settings" element={<ProtectedShell><SettingsPage /></ProtectedShell>} />

                <Route path="/" element={<LandingPage />} />
                <Route path="*" element={<Navigate to="/login" replace />} />
              </Routes>
            </BrowserRouter>
          </DataProvider>
        </OfflineProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
