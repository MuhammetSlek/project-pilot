import { useCallback, useEffect, useState } from 'react';
import { getProjects } from '../services/api';
import { ProjectContext } from './projectContext';

export const ProjectProvider = ({ children }) => {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Initial load: state is only updated from the promise callbacks, never
  // synchronously inside the effect body.
  useEffect(() => {
    let cancelled = false;

    getProjects()
      .then((data) => {
        if (!cancelled) {
          setProjects(data);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err.message);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const refreshProjects = useCallback(async () => {
    try {
      setError(null);
      setProjects(await getProjects());
    } catch (err) {
      setError(err.message);
    }
  }, []);

  return (
    <ProjectContext.Provider value={{ projects, loading, error, refreshProjects }}>
      {children}
    </ProjectContext.Provider>
  );
};
