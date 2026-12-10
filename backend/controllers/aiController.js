const { generateTasks } = require('../services/openaiService');

// POST /api/ai/tasks
const suggestTasks = async (req, res, next) => {
  try {
    const { name, description } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({ error: 'Project name is required' });
    }

    const tasks = await generateTasks({
      name: name.trim(),
      description: (description || '').trim(),
    });

    res.status(200).json({ tasks });
  } catch (error) {
    next(error);
  }
};

module.exports = { suggestTasks };
