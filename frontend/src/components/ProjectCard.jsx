import { useState } from 'react';
import { Link } from 'react-router';
import ProgressBar from './ProgressBar';
import DeleteProjectButton from './DeleteProjectButton';

const ProjectCard = ({ project, onDelete }) => {
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const { completed = 0, total = 0 } = project.progress || {};

  return (
    <article className="project-card">
      <h2>{project.name}</h2>
      <p className="muted">{project.description || 'No description yet.'}</p>

      <ProgressBar completed={completed} total={total} />

      <div className="card-actions">
        {!confirmingDelete && (
          <Link className="button" to={`/projects/${project._id}`}>
            Open
          </Link>
        )}
        <DeleteProjectButton
          projectName={project.name}
          buttonClassName="button danger"
          onConfirm={() => onDelete(project._id)}
          onConfirmationChange={setConfirmingDelete}
        />
      </div>
    </article>
  );
};

export default ProjectCard;
