import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { openDB, getAll, add, del, STORES, seedDefaultUser } from "../engines/db";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function init() {
      await openDB();
      await seedDefaultUser();
      const token = sessionStorage.getItem('eia_token');
      if (token) {
        try {
          const sessions = await getAll(STORES.SESSIONS);
          const session  = sessions.find(s => s.token === token && new Date(s.expiresAt) > new Date());
          if (session) {
            const users = await getAll(STORES.USERS);
            const u = users.find(u => u.id === session.userId);
            if (u) { const { passwordHash, ...safe } = u; setUser(safe); }
          } else {
            sessionStorage.removeItem('eia_token');
          }
        } catch {}
      }
      setLoading(false);
    }
    init();
  }, []);

  const login = useCallback(async (username, password) => {
    const users = await getAll(STORES.USERS);
    const u = users.find(u => u.username === username || u.email === username);
    if (!u) throw new Error('User not found');
    if (u.passwordHash !== btoa(password)) throw new Error('Incorrect password');
    const token     = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const expiresAt = new Date(Date.now() + 8 * 3600000).toISOString();
    await add(STORES.SESSIONS, { token, userId: u.id, expiresAt, createdAt: new Date().toISOString() });
    sessionStorage.setItem('eia_token', token);
    const { passwordHash, ...safe } = u;
    setUser(safe);
    return safe;
  }, []);

  const logout = useCallback(async () => {
    const token = sessionStorage.getItem('eia_token');
    if (token) {
      try { await del(STORES.SESSIONS, token); } catch {}
      sessionStorage.removeItem('eia_token');
    }
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() { return useContext(AuthContext); }
export default AuthContext;