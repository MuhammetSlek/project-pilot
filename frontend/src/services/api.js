// Protected helpers receive the in-memory token from their caller.
const request = async (path, options = {}, token) => {
  const response = await fetch(`/api${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(data?.error || `Request failed (${response.status})`);
  }

  return data;
};

// Returns the user and JWT from the existing login endpoint.
export const loginUser = (email, password) =>
  request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) });

export const registerUser = (email, password) =>
  request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) });

export const getProjects = (token) => request('/projects', {}, token);

export const getProject = (id, token) => request(`/projects/${id}`, {}, token);

export const createProject = (project, token) =>
  request('/projects', { method: 'POST', body: JSON.stringify(project) }, token);

export const updateProject = (id, updates, token) =>
  request(`/projects/${id}`, { method: 'PATCH', body: JSON.stringify(updates) }, token);

export const deleteProject = (id, token) => request(`/projects/${id}`, { method: 'DELETE' }, token);

export const addTask = (id, task, token) =>
  request(`/projects/${id}/tasks`, { method: 'POST', body: JSON.stringify(task) }, token);

export const updateTask = (id, taskId, updates, token) =>
  request(`/projects/${id}/tasks/${taskId}`, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  }, token);

export const deleteTask = (id, taskId, token) =>
  request(`/projects/${id}/tasks/${taskId}`, { method: 'DELETE' }, token);

export const suggestTasks = (project, token) =>
  request('/ai/tasks', { method: 'POST', body: JSON.stringify(project) }, token);
