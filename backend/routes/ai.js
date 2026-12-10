const express = require('express');
const router = express.Router();
const { suggestTasks } = require('../controllers/aiController');
const { requireAuth } = require('../middleware/authMiddleware');

router.post('/tasks', requireAuth, suggestTasks);

module.exports = router;
