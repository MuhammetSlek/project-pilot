const Project = require('../models/projectModel');
const { uniqueProjectSlug } = require('../services/slugService');

const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

const isObjectId = (value) => OBJECT_ID_PATTERN.test(String(value || ''));

// Project routes accept either the MongoDB _id or the project slug. Previous
// slugs keep resolving after a rename so old links do not break.
const findUserProject = async (idOrSlug, userId) => {
  const value = String(idOrSlug || '');
  const slug = value.toLowerCase();

  // Prefer a real id, then fall back to slug/history so a legacy hex-shaped
  // slug is still reachable.
  if (isObjectId(value)) {
    const byId = await Project.findOne({ _id: value, user: userId });
    if (byId) return byId;
  }

  return Project.findOne({ user: userId, $or: [{ slug }, { slugHistory: slug }] });
};

// GET /api/projects
const getProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json(projects);
  } catch (error) {
    next(error);
  }
};

// GET /api/projects/:id (id or slug)
const getProject = async (req, res, next) => {
  try {
    const project = await findUserProject(req.params.id, req.user._id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
};

// POST /api/projects
const createProject = async (req, res, next) => {
  try {
    const { description, tasks = [] } = req.body;
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';

    if (!name) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    const slug = await uniqueProjectSlug(req.user._id, name);

    const project = await Project.create({
      user: req.user._id,
      name,
      slug,
      description: (description || '').trim(),
      tasks: tasks
        .filter((task) => task && String(task.name || '').trim())
        .map((task) => ({
          name: String(task.name).trim(),
          completed: Boolean(task.completed),
        })),
    });

    res.status(201).json(project);
  } catch (error) {
    next(error);
  }
};

// PATCH /api/projects/:id (id or slug)
const updateProject = async (req, res, next) => {
  try {
    const project = await findUserProject(req.params.id, req.user._id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    if (typeof req.body.name === 'string') {
      const name = req.body.name.trim();
      if (!name) {
        return res.status(400).json({ error: 'Project name cannot be empty' });
      }
      if (name !== project.name) {
        const oldSlug = project.slug;
        const newSlug = await uniqueProjectSlug(req.user._id, name, project._id);

        project.name = name;
        if (newSlug !== oldSlug) {
          if (oldSlug) {
            project.slugHistory = [
              ...new Set([
                ...(project.slugHistory || []).filter((slug) => slug !== newSlug),
                oldSlug,
              ]),
            ];
          }
          project.slug = newSlug;
        }
      }
    }
    if (typeof req.body.description === 'string') {
      project.description = req.body.description.trim();
    }

    await project.save();

    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/projects/:id (id or slug)
const deleteProject = async (req, res, next) => {
  try {
    const project = await findUserProject(req.params.id, req.user._id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    await project.deleteOne();

    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
};

// POST /api/projects/:id/tasks (id or slug)
const addTask = async (req, res, next) => {
  try {
    const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';

    if (!name) {
      return res.status(400).json({ error: 'Task name is required' });
    }

    const project = await findUserProject(req.params.id, req.user._id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    project.tasks.push({ name });
    await project.save();

    res.status(201).json(project);
  } catch (error) {
    next(error);
  }
};

// PATCH /api/projects/:id/tasks/:taskId (project id or slug)
const updateTask = async (req, res, next) => {
  try {
    if (!isObjectId(req.params.taskId)) {
      return res.status(400).json({ error: 'Invalid task id' });
    }

    const project = await findUserProject(req.params.id, req.user._id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const task = project.tasks.id(req.params.taskId);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    if (typeof req.body.name === 'string') {
      if (!req.body.name.trim()) {
        return res.status(400).json({ error: 'Task name cannot be empty' });
      }
      task.name = req.body.name.trim();
    }
    if (typeof req.body.completed === 'boolean') {
      task.completed = req.body.completed;
    }

    await project.save();

    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/projects/:id/tasks/:taskId (project id or slug)
const deleteTask = async (req, res, next) => {
  try {
    if (!isObjectId(req.params.taskId)) {
      return res.status(400).json({ error: 'Invalid task id' });
    }

    const project = await findUserProject(req.params.id, req.user._id);

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    const task = project.tasks.id(req.params.taskId);

    if (!task) {
      return res.status(404).json({ error: 'Task not found' });
    }

    task.deleteOne();
    await project.save();

    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  addTask,
  updateTask,
  deleteTask,
};
