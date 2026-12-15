import { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router';
import { useAuthContext } from '../hooks/useAuthContext';
import { getCurrentUser } from '../services/api';

// Only renders nested project routes while authenticated.
const ProtectedRoute = () => {
  const { user, loading } = useAuthContext();
  const location = useLocation();
  const { key: locationKey } = location;
  const [validation, setValidation] = useState(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (loading || !user) return;

    const controller = new AbortController();

    getCurrentUser({ signal: controller.signal })
      .then(() => {
        if (!controller.signal.aborted) {
          setValidation({ user, locationKey, attempt, error: null });
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          // A 401 also clears authentication through the existing API notification.
          setValidation({ user, locationKey, attempt, error: err.message });
        }
      });

    return () => controller.abort();
  }, [user, loading, locationKey, attempt]);

  if (loading) return <p className="muted">Checking session…</p>;
  if (!user) {
    // Keep the intended URL, including its query and hash, for after login.
    const { pathname, search, hash } = location;
    return <Navigate to="/auth" state={{ from: { pathname, search, hash } }} replace />;
  }

  // Never reuse a previous page's validation while the new check is pending.
  if (
    validation?.user !== user ||
    validation.locationKey !== locationKey ||
    validation.attempt !== attempt
  ) {
    return <p className="muted">Checking session…</p>;
  }

  if (validation.error) {
    return (
      <div>
        <div className="error" role="alert">{validation.error}</div>
        <button className="button" type="button" onClick={() => setAttempt((value) => value + 1)}>
          Retry
        </button>
      </div>
    );
  }

  return <Outlet />;
};

export default ProtectedRoute;
