const mongoose = require('mongoose');
const Project = require('../models/projectModel');

const isValidId = (id) => mongoose.Types.ObjectId.isValid(id);

// GET /api/projects
const getProjects = async (req, res, next) => {
  try {
    const projects = await Project.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json(projects);
  } catch (error) {
    next(error);
  }
};

// GET /api/projects/:id
const getProject = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid project id' });
    }

    const project = await Project.findOne({ _id: req.params.id, user: req.user._id });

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
    const { name, description, tasks = [] } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    const project = await Project.create({
      user: req.user._id,
      name: name.trim(),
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

// PATCH /api/projects/:id
const updateProject = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid project id' });
    }

    const updates = {};
    if (typeof req.body.name === 'string') {
      if (!req.body.name.trim()) {
        return res.status(400).json({ error: 'Project name cannot be empty' });
      }
      updates.name = req.body.name.trim();
    }
    if (typeof req.body.description === 'string') {
      updates.description = req.body.description.trim();
    }

    const project = await Project.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      { $set: updates },
      { new: true, runValidators: true },
    );

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
};

// DELETE /api/projects/:id
const deleteProject = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid project id' });
    }

    const project = await Project.findOneAndDelete({
      _id: req.params.id,
      user: req.user._id,
    });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    res.status(200).json(project);
  } catch (error) {
    next(error);
  }
};

// POST /api/projects/:id/tasks
const addTask = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id)) {
      return res.status(400).json({ error: 'Invalid project id' });
    }
    if (!req.body.name || !req.body.name.trim()) {
      return res.status(400).json({ error: 'Task name is required' });
    }

    const project = await Project.findOne({ _id: req.params.id, user: req.user._id });

    if (!project) {
      return res.status(404).json({ error: 'Project not found' });
    }

    project.tasks.push({ name: req.body.name.trim() });
    await project.save();

    res.status(201).json(project);
  } catch (error) {
    next(error);
  }
};

// PATCH /api/projects/:id/tasks/:taskId
const updateTask = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id) || !isValidId(req.params.taskId)) {
      return res.status(400).json({ error: 'Invalid project or task id' });
    }

    const project = await Project.findOne({ _id: req.params.id, user: req.user._id });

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

// DELETE /api/projects/:id/tasks/:taskId
const deleteTask = async (req, res, next) => {
  try {
    if (!isValidId(req.params.id) || !isValidId(req.params.taskId)) {
      return res.status(400).json({ error: 'Invalid project or task id' });
    }

    const project = await Project.findOne({ _id: req.params.id, user: req.user._id });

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
