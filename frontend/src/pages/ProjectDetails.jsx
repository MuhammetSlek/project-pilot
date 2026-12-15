import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import ProgressBar from '../components/ProgressBar';
import DeleteProjectButton from '../components/DeleteProjectButton';
import { useProjectsContext } from '../hooks/useProjectsContext';
import {
  addTask,
  deleteProject,
  deleteTask,
  getProject,
  getCurrentUser,
  updateProject,
  updateTask,
} from '../services/api';

const ProjectDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { refreshProjects } = useProjectsContext();

  const [project, setProject] = useState(null);
  const [newTask, setNewTask] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [editing, setEditing] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [editPending, setEditPending] = useState(null);
  const [editError, setEditError] = useState(null);
  const editControllerRef = useRef(null);

  // Abandoned session checks must not open the editor or expire a newer session.
  useEffect(() => () => editControllerRef.current?.abort(), [id]);

  useEffect(() => {
    let cancelled = false;

    getProject(id)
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
  }, [id]);

  const handleToggleTask = async (task) => {
    const updated = await updateTask(id, task._id, { completed: !task.completed });
    setProject(updated);
    refreshProjects();
  };

  const handleAddTask = async (event) => {
    event.preventDefault();
    const trimmed = newTask.trim();

    if (!trimmed) {
      return;
    }

    const updated = await addTask(id, { name: trimmed });
    setProject(updated);
    setNewTask('');
    refreshProjects();
  };

  const handleRemoveTask = async (taskId) => {
    const updated = await deleteTask(id, taskId);
    setProject(updated);
    refreshProjects();
  };

  // Editing intentionally covers only the project name to keep the scope simple.
  const handleEditProject = async () => {
    if (editPending) return;

    const controller = new AbortController();
    editControllerRef.current = controller;
    setEditPending('checking');
    setEditError(null);

    try {
      await getCurrentUser({ signal: controller.signal });
      if (!controller.signal.aborted) {
        setDraftName(project.name);
        setEditing(true);
      }
    } catch (err) {
      if (!controller.signal.aborted) setEditError(err.message);
    } finally {
      if (!controller.signal.aborted) setEditPending(null);
    }
  };

  const handleSaveProjectName = async (event) => {
    event.preventDefault();
    if (editPending) return;

    const name = draftName.trim();
    if (!name) {
      setEditError('Project name cannot be empty');
      return;
    }

    const controller = editControllerRef.current;
    setEditPending('saving');
    setEditError(null);

    try {
      const updated = await updateProject(id, { name });
      if (!controller.signal.aborted) {
        setProject(updated);
        setEditing(false);
        setDraftName('');
        refreshProjects();
      }
    } catch (err) {
      if (!controller.signal.aborted) setEditError(err.message);
    } finally {
      if (!controller.signal.aborted) setEditPending(null);
    }
  };

  const handleCancelEdit = () => {
    editControllerRef.current?.abort();
    setEditing(false);
    setDraftName('');
    setEditError(null);
    setEditPending(null);
  };

  const handleDeleteProject = async () => {
    await deleteProject(id);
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
        {!editing && (
          <button className="button" type="button" onClick={handleEditProject} disabled={Boolean(editPending)}>
            {editPending === 'checking' ? 'Checking session…' : 'Edit project'}
          </button>
        )}
      </div>

      {editError && <div className="error" role="alert">{editError}</div>}
      {editing && (
        <form className="form-card" onSubmit={handleSaveProjectName}>
          <label htmlFor="edit-project-name">
            Project name
            <input
              id="edit-project-name"
              value={draftName}
              onChange={(event) => setDraftName(event.target.value)}
              disabled={editPending === 'saving'}
              required
            />
          </label>
          <div className="form-actions">
            <button className="button" type="submit" disabled={Boolean(editPending)}>
              {editPending === 'saving' ? 'Saving…' : 'Save'}
            </button>
            <button className="button ghost" type="button" onClick={handleCancelEdit} disabled={Boolean(editPending)}>
              Cancel
            </button>
          </div>
        </form>
      )}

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
          <DeleteProjectButton
            projectName={project.name}
            onConfirm={handleDeleteProject}
            label="Delete project"
            buttonClassName="button danger"
          />
        </div>
      </div>
    </section>
  );
};

export default ProjectDetails;
