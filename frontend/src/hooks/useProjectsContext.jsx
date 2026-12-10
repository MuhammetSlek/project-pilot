import { useContext } from 'react';
import { ProjectContext } from '../context/projectContext';

export const useProjectsContext = () => {
  const context = useContext(ProjectContext);

  if (!context) {
    throw new Error('useProjectsContext must be used inside a ProjectProvider');
  }

  return context;
};
