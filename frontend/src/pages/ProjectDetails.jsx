import { useAuthContext } from '../hooks/useAuthContext';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import ProgressBar from '../components/ProgressBar';
import { useProjectsContext } from '../hooks/useProjectsContext';
import {
  addTask,
  deleteProject,
  deleteTask,
  getProject,
  updateProject,
  updateTask,
} from '../services/api';

const ProjectDetails = () => {
  const { token } = useAuthContext();
  const { id } = useParams();
  const navigate = useNavigate();
  const { refreshProjects } = useProjectsContext();

  const [project, setProject] = useState(null);
  const [newTask, setNewTask] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;

    getProject(id, token)
      .then((data) => {
        if (!cancelled) {
          setProject(data);
          setError(null);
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
  }, [id, token]);

  const handleToggleTask = async (task) => {
    const updated = await updateTask(id, task._id, { completed: !task.completed }, token);
    setProject(updated);
    refreshProjects();
  };

  const handleAddTask = async (event) => {
    event.preventDefault();
    const trimmed = newTask.trim();

    if (!trimmed) {
      return;
    }

    const updated = await addTask(id, { name: trimmed }, token);
    setProject(updated);
    setNewTask('');
    refreshProjects();
  };

  const handleRemoveTask = async (taskId) => {
    const updated = await deleteTask(id, taskId, token);
    setProject(updated);
    refreshProjects();
  };

  const handleEditProject = async () => {
    const name = window.prompt('Project name', project.name);
    if (name === null) {
      return;
    }

    try {
      const updated = await updateProject(id, { name }, token);
      setProject(updated);
      refreshProjects();
    } catch (err) {
      window.alert(err.message);
    }
  };

  const handleDeleteProject = async () => {
    if (!window.confirm('Delete this project and all of its tasks?')) {
      return;
    }

    await deleteProject(id, token);
    await refreshProjects();
    navigate('/');
  };

  if (loading) {
    return <p className="muted">Loading project…</p>;
  }

  if (error) {
    return <div className="error">{error}</div>;
  }

  if (!project) {
    return <p className="empty">Project not found.</p>;
  }

  const { completed = 0, total = 0 } = project.progress || {};

  return (
    <section>
      <div className="page-head">
        <div>
          <Link to="/">← Back to My Projects</Link>
          <h1>{project.name}</h1>
          <p className="muted">{project.description || 'No description yet.'}</p>
        </div>
        <button className="button ghost" type="button" onClick={handleEditProject}>
          Edit project
        </button>
      </div>

      <div className="form-card">
        <ProgressBar completed={completed} total={total} />

        <ul className="task-list">
          {project.tasks.map((task) => (
            <li key={task._id}>
              <label className="task-name" style={{ margin: 0, fontWeight: 400 }}>
                <input
                  type="checkbox"
                  checked={task.completed}
                  onChange={() => handleToggleTask(task)}
                  style={{ width: 'auto', margin: 0 }}
                />
                <span className={task.completed ? 'completed' : ''}>{task.name}</span>
              </label>
              <button
                className="icon-button"
                type="button"
                aria-label={`Delete ${task.name}`}
                onClick={() => handleRemoveTask(task._id)}
              >
                ✕
              </button>
            </li>
          ))}
        </ul>

        {project.tasks.length === 0 && <p className="muted">No tasks yet.</p>}

        <form className="inline-form" onSubmit={handleAddTask}>
          <input
            value={newTask}
            onChange={(event) => setNewTask(event.target.value)}
            placeholder="Add a new task…"
            aria-label="New task"
          />
          <button className="button" type="submit">
            Add task
          </button>
        </form>

        <div className="form-actions">
          <button className="button ghost" type="button" onClick={handleDeleteProject}>
            Delete project
          </button>
        </div>
      </div>
    </section>
  );
};

export default ProjectDetails;
