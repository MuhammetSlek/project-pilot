import { BrowserRouter, Route, Routes } from 'react-router';
import './App.css';

// Pages & components
import Navbar from './components/Navbar';
import Auth from './pages/Auth';
import CreateProject from './pages/CreateProject';
import MyProjects from './pages/MyProjects';
import ProjectDetails from './pages/ProjectDetails';

function App() {
  return (
    <div className="App">
      <BrowserRouter>
        {/* Navbar stays inside BrowserRouter because it uses Link. */}
        <Navbar />
        <main className="pages">
          <Routes>
            <Route path="/" element={<MyProjects />} />
            <Route path="/projects/new" element={<CreateProject />} />
            <Route path="/projects/:id" element={<ProjectDetails />} />
            <Route path="/auth" element={<Auth />} />
          </Routes>
        </main>
      </BrowserRouter>
    </div>
  );
}

export default App;
