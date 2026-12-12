// Architectural decision: in-memory authentication
//
// The user and JWT are stored in React state rather than localStorage.
// This avoids persistent token storage and requires no backend changes.
//
// Trade-off: authentication is lost when the page is refreshed.
// The user must log in again.
//
// Future consideration: HttpOnly cookies for persistent authentication,
// subject to agreement between frontend and backend developers.

import { useState } from 'react';
import { AuthContext } from './authContext';
import { loginUser } from '../services/api';

// Owns authentication state in memory and shares it with child components.
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);

  const login = async (email, password) => {
    const data = await loginUser(email, password);
    // Keep the backend response in React state; a page refresh clears it.
    setUser(data.user);
    setToken(data.token);
  };

  const logout = () => {
    setUser(null);
    setToken(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};
