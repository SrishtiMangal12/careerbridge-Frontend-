import { createContext, useContext, useEffect, useState } from 'react';
import { api } from '../api/client.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('career-bridge-token');
    if (!token) {
      setReady(true);
      return;
    }
    api.get('/auth/me')
      .then(({ data }) => setUser(data))
      .catch(() => {
        localStorage.removeItem('career-bridge-token');
        setUser(null);
      })
      .finally(() => setReady(true));
  }, []);

  async function signIn(credentials) {
    const { data } = await api.post('/auth/login', credentials);
    localStorage.setItem('career-bridge-token', data.token);
    setUser(data.user);
    return data.user;
  }

  async function register(details) {
    const { data } = await api.post('/auth/register', details);
    localStorage.setItem('career-bridge-token', data.token);
    setUser(data.user);
    return data.user;
  }

  function signOut() {
    localStorage.removeItem('career-bridge-token');
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, ready, signIn, register, signOut, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}