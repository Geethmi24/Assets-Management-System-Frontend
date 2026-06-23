import { createContext, useContext, useEffect, useState } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

const guestUser = {
  fullName: 'Guest User',
  username: 'Guest',
  email: 'guest@local',
  role: 'Guest',
  department: ''
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('asset-manager-user');
    return saved ? JSON.parse(saved) : guestUser;
  });
  const [token, setToken] = useState(() => {
    const stored = localStorage.getItem('asset-manager-token');
    return stored && stored !== 'guest' ? stored : null;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (token && token !== 'guest') {
      api.defaults.headers.common.Authorization = `Bearer ${token}`;
      localStorage.setItem('asset-manager-token', token);
    } else {
      delete api.defaults.headers.common.Authorization;
      localStorage.removeItem('asset-manager-token');
    }

    if (!localStorage.getItem('asset-manager-user')) {
      localStorage.setItem('asset-manager-user', JSON.stringify(guestUser));
    }
  }, [token]);

  const login = async (credentials) => {
    setLoading(true);
    const response = await api.post('/auth/login', credentials);
    const { token: newToken, user: userData } = response.data;
    setToken(newToken);
    setUser(userData);
    localStorage.setItem('asset-manager-token', newToken);
    localStorage.setItem('asset-manager-user', JSON.stringify(userData));
    setLoading(false);
    return response.data;
  };

  const logout = () => {
    setToken(null);
    setUser(guestUser);
    localStorage.removeItem('asset-manager-token');
    localStorage.setItem('asset-manager-user', JSON.stringify(guestUser));
  };

  const register = async (payload) => {
    setLoading(true);
    const response = await api.post('/auth/register', payload);
    setLoading(false);
    return response.data;
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within AuthProvider');
  }
  return context;
};
