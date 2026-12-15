const express = require('express');
const router = express.Router();
const {
  getProjects,
  getProject,
  createProject,
  updateProject,
  deleteProject,
  addTask,
  updateTask,
  deleteTask,
} = require('../controllers/projectController');
const { requireAuth } = require('../middleware/authMiddleware');

// Every project route belongs to the signed-in user.
// The :id segment accepts either the project _id or its slug.
router.use(requireAuth);

router.get('/', getProjects);
router.post('/', createProject);

router.get('/:id', getProject);
router.patch('/:id', updateProject);
router.delete('/:id', deleteProject);

router.post('/:id/tasks', addTask);
router.patch('/:id/tasks/:taskId', updateTask);
router.delete('/:id/tasks/:taskId', deleteTask);

module.exports = router;
