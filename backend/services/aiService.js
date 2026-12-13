const { generateTasks: generateWithGroq } = require('./groqService');
const { generateTasks: generateMockTasks } = require('./mockAiService');

// MOCK_AI is a development switch, off by default.
const isMockMode = () => String(process.env.MOCK_AI).toLowerCase() === 'true';

// Single entry point for AI task suggestions. Controllers call this and never
// need to know which provider is active.
const generateTasks = async (project) => {
  if (isMockMode()) {
    console.log('[AI] MOCK_AI=true - returning canned task suggestions (no provider call)');
    return generateMockTasks(project);
  }

  return generateWithGroq(project);
};

module.exports = { generateTasks, isMockMode };
