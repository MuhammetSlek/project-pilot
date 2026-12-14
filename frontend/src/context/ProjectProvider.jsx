import { useCallback, useEffect, useRef, useState } from 'react';
import { getProjects } from '../services/api';
import { useAuthContext } from '../hooks/useAuthContext';
import { ProjectContext } from './projectContext';

export const ProjectProvider = ({ children }) => {
  const { user } = useAuthContext();

  // Reset project and page state when the authenticated user changes.
  return (
    <ProjectSessionProvider key={user?._id ?? 'logged-out'} user={user}>
      {children}
    </ProjectSessionProvider>
  );
};

const ProjectSessionProvider = ({ user, children }) => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(Boolean(user));
  const [error, setError] = useState(null);
  const sessionRef = useRef(null);

  const refreshProjects = useCallback(async () => {
    const session = sessionRef.current;
    if (!user || !session?.active || session.user !== user) return;

    try {
      setError(null);
      const data = await getProjects();
      // Ignore responses from a session that has ended or changed.
      if (session.active) setProjects(data);
    } catch (err) {
      if (session.active) setError(err.message);
    }
  }, [user]);

  useEffect(() => {
    const session = { user, active: true };
    sessionRef.current = session;

    if (user) {
      getProjects()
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
  }, [user]);

  return (
    <ProjectContext.Provider value={{ projects, loading, error, refreshProjects }}>
      {children}
    </ProjectContext.Provider>
  );
};
