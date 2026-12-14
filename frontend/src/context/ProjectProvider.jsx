import { useCallback, useEffect, useRef, useState } from 'react';
import { getProjects } from '../services/api';
import { useAuthContext } from '../hooks/useAuthContext';
import { ProjectContext } from './projectContext';

export const ProjectProvider = ({ children }) => {
  const { user, token } = useAuthContext();

  // A new authentication session starts with fresh project and page state.
  return (
    <ProjectSessionProvider key={token ?? 'logged-out'} user={user} token={token}>
      {children}
    </ProjectSessionProvider>
  );
};

const ProjectSessionProvider = ({ user, token, children }) => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(Boolean(user && token));
  const [error, setError] = useState(null);
  const sessionRef = useRef(null);

  const refreshProjects = useCallback(async () => {
    const session = sessionRef.current;
    if (!user || !token || !session?.active || session.token !== token) return;

    try {
      setError(null);
      const data = await getProjects(token);
      // Ignore responses from a session that has ended or changed.
      if (session.active) setProjects(data);
    } catch (err) {
      if (session.active) setError(err.message);
    }
  }, [user, token]);

  useEffect(() => {
    const session = { token, active: true };
    sessionRef.current = session;

    if (user && token) {
      getProjects(token)
        .then((data) => {
          if (session.active) setProjects(data);
        })
        .catch((err) => {
          if (session.active) setError(err.message);
        })
        .finally(() => {
          if (session.active) setLoading(false);
        });
    }

    // Also prevents an unfinished refresh from restoring old project data.
    return () => {
      session.active = false;
    };
  }, [user, token]);

  return (
    <ProjectContext.Provider value={{ projects, loading, error, refreshProjects }}>
      {children}
    </ProjectContext.Provider>
  );
};
