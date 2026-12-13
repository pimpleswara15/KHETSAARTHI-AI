import { useCallback, useContext, useEffect, useState } from 'react';
import AuthContext from './authContextDefinition';
import { API_CONFIG } from '../services/apiConfig';
import { apiRequest, getStoredToken, setStoredToken } from '../services/apiClient';
import { userSafeMessage } from '../services/errorMessages';

// Demo mode must survive an accidental refresh on stage. sessionStorage keeps it
// for the tab, but logging in (or closing the tab) still clears it.
const DEMO_SESSION_KEY = 'ks_demo_session_role';
const DEMO_ROLES = new Set(['farmer', 'buyer', 'admin']);

function readDemoSession() {
  try {
    const saved = sessionStorage.getItem(DEMO_SESSION_KEY);
    return DEMO_ROLES.has(saved) ? saved : null;
  } catch {
    return null;
  }
}

function writeDemoSession(role) {
  try {
    if (role) sessionStorage.setItem(DEMO_SESSION_KEY, role);
    else sessionStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // Storage can be blocked in private modes; demo mode then lasts one page view.
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [demoRole, setDemoRole] = useState(readDemoSession); // Explicit offline UI demo mode only
  const [authLoading, setAuthLoading] = useState(() => Boolean(getStoredToken()));
  const [authError, setAuthError] = useState('');

  const loadCurrentUser = useCallback(async (overrideToken) => {
    const activeToken = overrideToken ?? getStoredToken();
    if (!activeToken) {
      setUser(null);
      setProfile(null);
      setAuthLoading(false);
      return null;
    }

    setAuthLoading(true);
    setAuthError('');
    try {
      const res = await apiRequest(API_CONFIG.endpoints.auth.me, { token: activeToken });
      setUser(res.data.user);
      setProfile(res.data.profile);
      setToken(activeToken);
      setDemoRole(null);
      return res.data;
    } catch (err) {
      setStoredToken(null);
      setToken(null);
      setUser(null);
      setProfile(null);
      if (err.status === 401) {
        setAuthError(
          userSafeMessage(err.message, 'Your session expired. Please sign in again.')
        );
      }
      return null;
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCurrentUser();
  }, [loadCurrentUser]);

  // Keep the demo session aligned with state so a refresh never drops the user
  // onto a login screen that needs the database.
  useEffect(() => {
    writeDemoSession(demoRole);
  }, [demoRole]);

  const registerUser = async (payload) => {
    setAuthError('');
    const res = await apiRequest(API_CONFIG.endpoints.auth.register, {
      method: 'POST',
      body: payload,
    });
    const { token: newToken, user: newUser, profile: newProfile } = res.data;
    setStoredToken(newToken);
    setToken(newToken);
    setUser(newUser);
    setProfile(newProfile);
    setDemoRole(null);
    return res.data;
  };

  const loginUser = async ({ email, password, role }) => {
    setAuthError('');
    const res = await apiRequest(API_CONFIG.endpoints.auth.login, {
      method: 'POST',
      body: { email, password, role },
    });
    const { token: newToken, user: loggedUser, profile: loggedProfile } = res.data;
    setStoredToken(newToken);
    setToken(newToken);
    setUser(loggedUser);
    setProfile(loggedProfile);
    setDemoRole(null);
    return res.data;
  };

  const enterOfflineDemo = (role) => {
    // Only the three known workspaces can be entered as an offline demo.
    if (!DEMO_ROLES.has(role)) return;
    setStoredToken(null);
    setToken(null);
    setUser(null);
    setProfile(null);
    setAuthError('');
    setDemoRole(role);
  };

  const logout = () => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    setProfile(null);
    setDemoRole(null);
    setAuthError('');
  };

  const isAuthenticated = Boolean(user && token);
  const isDemoMode = Boolean(!isAuthenticated && demoRole);
  const activeRole = user?.role || demoRole || null;

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        profile,
        setUser,
        setProfile,
        authLoading,
        authError,
        setAuthError,
        isAuthenticated,
        isDemoMode,
        demoRole,
        activeRole,
        registerUser,
        loginUser,
        loadCurrentUser,
        enterOfflineDemo,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

// The context object itself lives in authContextDefinition.js so that editing
// this provider file during development never swaps the context instance.
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}

