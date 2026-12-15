import { useContext } from 'react';
import { AuthContext } from '../context/authContext';

// Reads authentication state and ensures an AuthProvider is present.
export const useAuthContext = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuthContext must be used inside an AuthProvider');
  }

  return context;
};
