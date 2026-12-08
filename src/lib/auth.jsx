import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api, tokens } from "./api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const reload = useCallback(async () => {
    try {
      const me = await api.auth.me();
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => {
    reload().finally(() => setReady(true));
  }, [reload]);

  const login = async (identifier, password) => {
    const u = await api.auth.login({ identifier, password });
    setUser(u);
    return u;
  };

  const logout = async () => {
    try { await api.auth.logout(); } catch { tokens.clear(); }
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, ready, setUser, reload, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
