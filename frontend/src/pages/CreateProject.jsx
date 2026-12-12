import { useAuthContext } from '../hooks/useAuthContext';
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useProjectsContext } from '../hooks/useProjectsContext';
import { createProject, suggestTasks } from '../services/api';

const CreateProject = () => {
  const { token } = useAuthContext();
  const navigate = useNavigate();
  const { refreshProjects } = useProjectsContext();

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [tasks, setTasks] = useState([]);
  const [newTask, setNewTask] = useState('');
  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const handleAddTask = (event) => {
    event.preventDefault();
    const trimmed = newTask.trim();

    if (trimmed) {
      setTasks((current) => [...current, trimmed]);
      setNewTask('');
    }
  };

  const handleRemoveTask = (index) => {
    setTasks((current) => current.filter((_, i) => i !== index));
  };

  const handleSuggestTasks = async () => {
    if (!name.trim()) {
      setError('Enter a project name before generating tasks.');
      return;
    }

    try {
      setGenerating(true);
      setError(null);
      const { tasks: suggested } = await suggestTasks({ name, description }, token);
      setTasks((current) => [...current, ...suggested.filter((task) => !current.includes(task))]);
    } catch (err) {
      setError(err.message);
    } finally {
      setGenerating(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    try {
      setSaving(true);
      setError(null);
      const project = await createProject({
        name,
        description,
        tasks: tasks.map((task) => ({ name: task })),
      }, token);
      await refreshProjects();
      navigate(`/projects/${project._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <section>
      <div className="page-head">
        <h1>Create Project</h1>
      </div>

      <form className="form-card" onSubmit={handleSubmit}>
        {error && <div className="error">{error}</div>}

        <label htmlFor="project-name">
          Project name
          <input
            id="project-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="My portfolio website"
            required
          />
        </label>

        <label htmlFor="project-description">
          Description
          <textarea
            id="project-description"
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            placeholder="Build a personal portfolio website to showcase my development projects."
          />
        </label>

        <label>Tasks</label>
        <button
          className="button ghost"
          type="button"
          onClick={handleSuggestTasks}
          disabled={generating}
        >
          {generating ? 'Generating…' : '✨ Generate tasks with AI'}
        </button>

        {tasks.length > 0 && (
          <ul className="task-list">
            {tasks.map((task, index) => (
              <li key={`${task}-${index}`}>
                <span className="task-name">{task}</span>
                <button
                  className="icon-button"
                  type="button"
                  aria-label={`Remove ${task}`}
                  onClick={() => handleRemoveTask(index)}
                >
                  ✕
                </button>
              </li>
            ))}
          </ul>
        )}

        <div className="inline-form">
          <input
            value={newTask}
            onChange={(event) => setNewTask(event.target.value)}
            placeholder="Add a task manually…"
            aria-label="New task"
          />
          <button className="button" type="button" onClick={handleAddTask}>
            Add task
          </button>
        </div>

        <div className="form-actions">
          <button className="button" type="submit" disabled={saving}>
            {saving ? 'Saving…' : 'Save project'}
          </button>
        </div>
      </form>
    </section>
  );
};

export default CreateProject;
