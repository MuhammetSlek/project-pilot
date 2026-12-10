// Development stand-in for a real AI provider.
// Returns a deterministic task list, so the UI can be built without credits.
const generateTasks = async ({ name }) => {
  const project = (name || 'your project').trim();

  return [
    `Define the scope of ${project}`,
    `Plan the structure and main features of ${project}`,
    `Design the UI and layout for ${project}`,
    `Build the core components of ${project}`,
    `Test ${project} end to end`,
    `Deploy and review ${project}`,
  ];
};

module.exports = { generateTasks };
