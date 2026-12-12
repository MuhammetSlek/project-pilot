import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AuthProvider } from './context/AuthProvider';
import { ProjectProvider } from './context/ProjectProvider';
import './index.css';
import App from './App.jsx';

// Mounts the app with its shared authentication and project providers.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    {/* AuthProvider makes authentication state available throughout the app.
        ProjectProvider is nested inside it so it can access the current user. */}
    <AuthProvider>
      <ProjectProvider>
        <App />
      </ProjectProvider>
    </AuthProvider>
  </StrictMode>,
);
