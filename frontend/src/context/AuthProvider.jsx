// The backend owns the JWT in an HttpOnly cookie. React stores only the user.
// Restore the current user after refresh before making routing decisions.
import { useEffect, useState } from 'react';
import { AuthContext } from './authContext';
import { getCurrentUser, loginUser, logoutUser, onSessionExpired } from '../services/api';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user) return;

    // ProtectedRoute redirects once the expired session is cleared.
    return onSessionExpired(() => {
      setUser(null);
      setError(null);
    });
  }, [user]);

  useEffect(() => {
    let cancelled = false;

    getCurrentUser()
      .then((data) => {
        if (!cancelled) setUser(data.user);
      })
      .catch((err) => {
        // A 401 means there is no valid session; other failures should be visible.
        if (!cancelled && err.status !== 401) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = async (email, password) => {
    const data = await loginUser(email, password);
    setError(null);
    setUser(data.user);
  };

  const logout = async () => {
    // Clear local state only after the backend has cleared the cookie.
    await logoutUser();
    setError(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, error, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
