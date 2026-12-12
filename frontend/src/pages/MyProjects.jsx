import { useAuthContext } from '../hooks/useAuthContext';
import { Link } from 'react-router';
import ProjectCard from '../components/ProjectCard';
import { useProjectsContext } from '../hooks/useProjectsContext';
import { deleteProject } from '../services/api';

const MyProjects = () => {
  const { token } = useAuthContext();
  const { projects, loading, error, refreshProjects } = useProjectsContext();

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this project and all of its tasks?')) {
      return;
    }

    try {
      await deleteProject(id, token);
      await refreshProjects();
    } catch (err) {
      window.alert(err.message);
    }
  };

  if (loading) {
    return <p className="muted">Loading projects…</p>;
  }

  return (
    <section>
      <div className="page-head">
        <h1>My Projects</h1>
        <Link className="button" to="/projects/new">
          + New project
        </Link>
      </div>

      {error && <div className="error">{error}</div>}

      {!error && projects.length === 0 && (
        <p className="empty">No projects yet. Create your first one.</p>
      )}

      {!error && projects.length > 0 && (
        <div className="project-grid">
          {projects.map((project) => (
            <ProjectCard key={project._id} project={project} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </section>
  );
};

export default MyProjects;
