// Every request goes through Vite's /api proxy to the Express backend.
const request = async (path, options = {}) => {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }

  return data;
};

export const getProjects = () => request('/projects');

export const getProject = (id) => request(`/projects/${id}`);

export const createProject = (project) =>
  request('/projects', { method: 'POST', body: JSON.stringify(project) });

export const updateProject = (id, updates) =>
  request(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(updates) });

export const deleteProject = (id) => request(`/projects/${id}`, { method: 'DELETE' });

export const addTask = (id, task) =>
  request(`/projects/${id}/tasks`, { method: 'POST', body: JSON.stringify(task) });

export const updateTask = (id, taskId, updates) =>
  request(`/projects/${id}/tasks/${taskId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });

export const deleteTask = (id, taskId) =>
  request(`/projects/${id}/tasks/${taskId}`, { method: 'DELETE' });

export const suggestTasks = (project) =>
  request('/ai/tasks', { method: 'POST', body: JSON.stringify(project) });
