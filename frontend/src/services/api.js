// The browser sends the HttpOnly session cookie; JavaScript does not handle the JWT.
const sessionExpiredListeners = new Set();

// Let AuthProvider clear its state without coupling this service to React.
export const onSessionExpired = (listener) => {
  sessionExpiredListeners.add(listener);
  return () => sessionExpiredListeners.delete(listener);
};

const request = async (path, options = {}, requiresAuth = true) => {
  const response = await fetch(`/api${path}`, {
    ...options,
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => null);

  // An abandoned session check must not expire a newer session.
  options.signal?.throwIfAborted();

  if (!response.ok) {
    if (response.status === 401 && requiresAuth) {
      sessionExpiredListeners.forEach((listener) => listener());
    }
    const error = new Error(data?.error || `Request failed (${response.status})`);
    error.status = response.status;
    throw error;
  }

  return data;
};

// Authentication responses include a user; the returned JWT is ignored.
export const loginUser = (email, password) =>
  request('/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }, false);

export const getCurrentUser = (options = {}) => request('/auth/me', options);

export const logoutUser = () => request('/auth/logout', { method: 'POST' }, false);

export const registerUser = (email, password) =>
  request('/auth/register', { method: 'POST', body: JSON.stringify({ email, password }) }, false);

export const getProjects = () => request('/projects');

export const getProject = (id) => request(`/projects/${id}`, {});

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
