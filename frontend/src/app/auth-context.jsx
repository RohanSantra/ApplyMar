import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/services.js';
import { getErrorMessage, initializeCsrf, isUnauthorized, mockMode } from '../api/client.js';
import { switchMockRole } from '../mocks/store.js';

const AuthContext = createContext(null);

function dashboardPath(user) {
  if (user?.roles?.includes('ADMIN')) return '/admin/dashboard';
  if (user?.roles?.includes('RECRUITER')) return '/recruiter/dashboard';
  return '/candidate/dashboard';
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [demoAccess, setDemoAccess] = useState(null);
  const [authConfig, setAuthConfig] = useState(null);
  const [authConfigError, setAuthConfigError] = useState('');
  const loadAuthConfig = useCallback(async () => {
    setAuthConfigError('');
    try { setAuthConfig(await authApi.configuration()); }
    catch (requestError) { setAuthConfigError(getErrorMessage(requestError, 'Sign-in settings could not be loaded. Please retry.')); }
  }, []);

  useEffect(() => { loadAuthConfig(); }, [loadAuthConfig]);

  useEffect(() => {
    let active = true;
    authApi.demoAccounts().then((access) => {
      if (active && access?.accounts?.length) setDemoAccess(access);
    }).catch(() => { /* Demo access is optional and unavailable outside development. */ });
    return () => { active = false; };
  }, []);

  const restore = useCallback(async () => {
    setError('');
    try {
      await initializeCsrf();
      const restored = await authApi.me();
      setUser(restored);
    } catch (requestError) {
      if (isUnauthorized(requestError)) {
        setUser(null);
      } else {
        setUser(null);
        setError(getErrorMessage(requestError, 'Could not connect to the ApplyMar API.'));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    restore();
    const onSessionChange = () => {
      restore();
    };
    window.addEventListener('applymar:session-changed', onSessionChange);
    return () => window.removeEventListener('applymar:session-changed', onSessionChange);
  }, [restore]);

  const signIn = useCallback(async (payload) => {
    setError('');
    await initializeCsrf();
    const signedIn = await authApi.login(payload);
    setUser(signedIn);
    window.dispatchEvent(new Event('applymar:session-changed'));
    return signedIn;
  }, []);

  const register = useCallback(async (kind, payload) => {
    setError('');
    await initializeCsrf();
    return kind === 'RECRUITER'
      ? await authApi.registerRecruiter(payload)
      : await authApi.registerCandidate(payload);
  }, []);

  const signInDemo = useCallback(async (role, captchaToken = '') => {
    const account = demoAccess?.accounts.find((entry) => entry.role === role);
    if (!account) throw new Error('This demo account is unavailable.');
    return signIn({ email: account.email, password: demoAccess.password, captchaToken });
  }, [demoAccess, signIn]);

  const signOut = useCallback(async () => {
    setError('');
    try {
      await initializeCsrf();
      await authApi.logout();
    } finally {
      setUser(null);
      window.dispatchEvent(new Event('applymar:session-changed'));
    }
  }, []);

  const setMockRole = useCallback((role) => {
    if (!mockMode) return;
    const nextUser = switchMockRole(role);
    setUser(nextUser);
    window.dispatchEvent(new Event('applymar:session-changed'));
  }, []);

  const value = useMemo(() => ({
    user,
    loading,
    error,
    mockMode,
    signIn,
    demoAccess,
    authConfig,
    authConfigError,
    loadAuthConfig,
    signInDemo,
    register,
    signOut,
    refresh: restore,
    setMockRole,
    dashboardPath: dashboardPath(user),
  }), [user, loading, error, signIn, demoAccess, authConfig, authConfigError, loadAuthConfig, signInDemo, register, signOut, restore, setMockRole]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider.');
  return context;
}
