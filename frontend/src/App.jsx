import { BrowserRouter, Route, Routes } from 'react-router';
import './App.css';

import Navbar from './components/Navbar';
import ProtectedRoute from './components/ProtectedRoute';
import Auth from './pages/Auth';
import CreateProject from './pages/CreateProject';
import MyProjects from './pages/MyProjects';
import NotFound from './pages/NotFound';
import ProjectDetails from './pages/ProjectDetails';

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        <Navbar />
        <main className="pages">
          <Routes>
            {/* Protected routes — authentication required */}
            <Route element={<ProtectedRoute />}>
              <Route path="/" element={<MyProjects />} />
              <Route path="/projects/new" element={<CreateProject />} />
              <Route path="/projects/:id" element={<ProjectDetails />} />
              <Route path="*" element={<NotFound />} />
            </Route>
            {/* Public authentication route */}
            <Route path="/auth" element={<Auth />} />
          </Routes>
        </main>
      </BrowserRouter>
    </div>
  );
}

export default App;
