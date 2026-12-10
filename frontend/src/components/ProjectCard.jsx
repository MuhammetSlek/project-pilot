import { Link } from 'react-router';
import ProgressBar from './ProgressBar';

const ProjectCard = ({ project, onDelete }) => {
  const { completed = 0, total = 0 } = project.progress || {};

  return (
    <article className="project-card">
      <h2>{project.name}</h2>
      <p className="muted">{project.description || 'No description yet.'}</p>

      <ProgressBar completed={completed} total={total} />

      <div className="card-actions">
        <Link className="button" to={`/projects/${project._id}`}>
          Open
        </Link>
        <button className="button ghost" type="button" onClick={() => onDelete(project._id)}>
          Delete
        </button>
      </div>
    </article>
  );
};

export default ProjectCard;
