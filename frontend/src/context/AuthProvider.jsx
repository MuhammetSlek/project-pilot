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
