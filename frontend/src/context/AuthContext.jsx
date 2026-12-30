
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { MOCK_USERS } from '../mocks/users';
import { MOCK_ORGANISATIONS } from '../mocks/organisations';
import { loadToken, setAuthToken, USE_MOCK_API } from '../api/client';
import { civicApi } from '../api/services';

const AuthContext = createContext(null);

const SESSION_KEY = USE_MOCK_API ? 'civicpulse_session_v1' : 'civicpulse_api_user';
const NO_ORG = { id: '', name: '—', shortCode: 'CP', center: [22.6, 79] };

function loadSession() {
  try {
    if (!USE_MOCK_API && !loadToken()) return null;
    const raw = localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function saveSession(user, remember) {
  try {
    localStorage.removeItem(SESSION_KEY);
    sessionStorage.removeItem(SESSION_KEY);
    if (user) {
      (remember ? localStorage : sessionStorage).setItem(SESSION_KEY, JSON.stringify(user));
    }
  } catch {
    // Storage blocked: session lasts until page is closed.
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => loadSession());
  const [localUsers, setLocalUsers] = useState(USE_MOCK_API ? MOCK_USERS : []);
  const [remoteUsers, setRemoteUsers] = useState([]);
  const [remoteOrgs, setRemoteOrgs] = useState([]);
  const [activeOrgId, setActiveOrgId] = useState(
    () => loadSession()?.orgId || (USE_MOCK_API ? 'org-metro' : '')
  );

  const persistUser = useCallback((nextUser, remember = true) => {
    setUser(nextUser);
    saveSession(nextUser, remember);
    if (nextUser) setActiveOrgId(nextUser.orgId);
  }, []);

  const logout = useCallback(() => {
    setAuthToken(null);
    setRemoteUsers([]);
    persistUser(null);
  }, [persistUser]);

  const refresh = useCallback(async () => {
    if (USE_MOCK_API) return;
    try {
      setRemoteOrgs(await civicApi.listOrganisations());
      if (user && !user.mustChangePassword) {
        setRemoteUsers(await civicApi.listUsers());
      }
    } catch {
      // Keep existing data.
    }
  }, [user]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    window.addEventListener('civicpulse:unauthorised', logout);
    return () => window.removeEventListener('civicpulse:unauthorised', logout);
  }, [logout]);

  const startSession = useCallback((res, remember) => {
    setAuthToken(res.token, remember);
    persistUser(res.user, remember);
    return { ok: true, user: res.user };
  }, [persistUser]);

  // Login: real backend sends OTP challenge; mock login remains unchanged.
  const login = useCallback(
    async ({ email, password, remember = true }) => {
      if (!USE_MOCK_API) {
        try {
          const res = await civicApi.login({ email, password });
          return {
            ok: true,
            challengeId: res.challengeId,
            message: res.message,
          };
        } catch (err) {
          return {
            ok: false,
            error: err.status && err.status < 500
              ? err.message
              : 'Cannot reach the backend. Is it running?',
          };
        }
      }

      const found = localUsers.find(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase()
      );

      if (!found || found.password !== password) {
        return {
          ok: false,
          error: 'Invalid email or password. Try a demo role below.',
        };
      }

      const { password: _, ...safeUser } = found;
      persistUser(safeUser, remember);
      return { ok: true, user: safeUser };
    },
    [localUsers, persistUser]
  );

  // Verify login OTP and create session.
  const verifyLoginOtp = useCallback(async (challengeId, otp, remember = true) => {
    try {
      const res = await civicApi.verifyLoginOtp({ challengeId, otp });
      return startSession(res, remember);
    } catch (err) {
      return {
        ok: false,
        error: err.status && err.status < 500
          ? err.message
          : 'Unable to verify OTP. Please try again.',
      };
    }
  }, [startSession]);

  // Forgot password: request OTP.
  const forgotPassword = useCallback(async (email) => {
    try {
      return {
        ok: true,
        ...(await civicApi.forgotPassword({ email })),
      };
    } catch (err) {
      return {
        ok: false,
        error: err.status && err.status < 500
          ? err.message
          : 'Unable to process your request. Please try again.',
      };
    }
  }, []);

  // Reset password using OTP.
  const resetPassword = useCallback(async (challengeId, otp, newPassword) => {
    try {
      const res = await civicApi.resetPassword({
        challengeId,
        otp,
        newPassword,
      });
      return { ok: true, ...res };
    } catch (err) {
      return {
        ok: false,
        error: err.status && err.status < 500
          ? err.message
          : 'Unable to reset password. Please try again.',
      };
    }
  }, []);

  const loginAsDemo = useCallback(
    (roleName) => {
      const found = localUsers.find(
        (u) => u.role === roleName && u.orgId === 'org-metro'
      ) || localUsers.find((u) => u.role === roleName);

      if (!found) return null;

      const { password: _, ...safeUser } = found;
      persistUser(safeUser);
      return safeUser;
    },
    [localUsers, persistUser]
  );

  const register = useCallback(
    async ({ fullName, email, password, orgId }) => {
      if (!USE_MOCK_API) {
        try {
          return startSession(
            await civicApi.register({ fullName, email, password, orgId }),
            true
          );
        } catch (err) {
          return {
            ok: false,
            error: err.status && err.status < 500
              ? err.message
              : 'Cannot reach the backend. Is it running?',
          };
        }
      }

      if (localUsers.some(
        (u) => u.email.toLowerCase() === email.trim().toLowerCase()
      )) {
        return { ok: false, error: 'An account with this email already exists.' };
      }

      const parts = fullName.trim().split(/\s+/);
      const initials = parts.slice(0, 2)
        .map((p) => p[0]?.toUpperCase() || '')
        .join('') || 'CP';

      const newUser = {
        id: `usr-${Date.now()}`,
        orgId: orgId || 'org-metro',
        name: fullName.trim(),
        initials,
        email: email.trim().toLowerCase(),
        password,
        role: 'Resident',
        department: 'Citizen Account',
        phone: '',
      };

      setLocalUsers((prev) => [...prev, newUser]);

      const { password: _, ...safeUser } = newUser;
      persistUser(safeUser);
      return { ok: true, user: safeUser };
    },
    [localUsers, persistUser, startSession]
  );

  const changePassword = useCallback(async (currentPassword, newPassword) => {
    const updated = await civicApi.changePassword({
      currentPassword,
      newPassword,
    });
    persistUser(
      updated,
      Boolean(localStorage.getItem(SESSION_KEY))
    );
  }, [persistUser]);

  const switchOrg = useCallback(
    (orgId) => {
      if (!user || user.role !== 'Administrator') return;
      setActiveOrgId(orgId);
    },
    [user]
  );

  const organisations = USE_MOCK_API ? MOCK_ORGANISATIONS : remoteOrgs;

  const users = useMemo(
    () => (
      USE_MOCK_API
        ? localUsers.map(({ password: _, ...u }) => u)
        : remoteUsers
    ),
    [localUsers, remoteUsers]
  );

  const activeOrg = useMemo(() => {
    const found = organisations.find((o) => o.id === activeOrgId)
      || organisations[0]
      || NO_ORG;

    return { ...found, center: found.center || NO_ORG.center };
  }, [organisations, activeOrgId]);

  return (
    <AuthContext.Provider
      value={{
        user,
        users,
        organisations,
        activeOrgId: user?.role === 'Administrator'
          ? activeOrgId
          : user?.orgId || activeOrgId,
        activeOrg,
        isAdmin: user?.role === 'Administrator',
        isManager: user?.role === 'Department Manager' || user?.role === 'Administrator',
        isOfficer: user?.role === 'Field Officer',
        isResident: user?.role === 'Resident',
        login,
        verifyLoginOtp,
        forgotPassword,
        resetPassword,
        loginAsDemo,
        register,
        changePassword,
        refresh,
        logout,
        switchOrg,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
