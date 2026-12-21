// Who is logged in? Shared by all components through React context (no prop drilling).
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { setUnauthorizedHandler } from '../data/http';
import { accountService } from '../logic/accountService';
import type { User } from '../logic/models';

interface AuthValue {
  user: User | null;
  ready: boolean;                       // false until the stored token has been checked
  login: (username: string, password: string) => Promise<void>;
  logout: () => void;
  setUser: (user: User | null) => void; // used after the e-mail was changed
}

const AuthContext = createContext<AuthValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [ready, setReady] = useState(false);

  // On start: if a token is stored, ask the backend who it belongs to.
  useEffect(() => {
    accountService.restoreSession().then((u) => { setUser(u); setReady(true); });
  }, []);

  const logout = useCallback(() => { accountService.logout(); setUser(null); }, []);

  // If the backend says "401" (token expired), log out so the user can log in again.
  useEffect(() => {
    setUnauthorizedHandler(logout);
    return () => setUnauthorizedHandler(null);
  }, [logout]);

  const login = useCallback(async (username: string, password: string) => {
    setUser(await accountService.login(username, password));
  }, []);

  const value = useMemo(() => ({ user, ready, login, logout, setUser }), [user, ready, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthValue {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>');
  return value;
}
