import { Navigate, Outlet } from 'react-router';
import { useAuthContext } from '../hooks/useAuthContext';

// Only renders nested project routes while authenticated.
const ProtectedRoute = () => {
  const { user } = useAuthContext();

  return user ? <Outlet /> : <Navigate to="/auth" replace />;
};

export default ProtectedRoute;
