import { useState } from 'react';
import { AuthContext } from './authContext';

// Owns the current user state and shares it with child components.
export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);

  return (
    <AuthContext.Provider value={{ user, setUser }}>
      {children}
    </AuthContext.Provider>
  );
};
