const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const DEFAULT_MODEL = process.env.GROQ_MODEL || 'openai/gpt-oss-120b';
const MAX_TASKS = 10;

const SYSTEM_PROMPT = `You are a project planning assistant.
Break a user's project into clear, actionable tasks.
Return JSON only, in this shape: { "tasks": ["Task one", "Task two"] }.
Rules:
- Return between 4 and 8 tasks.
- Each task starts with a verb and is concise (no more than 12 words).
- Tasks should be in a sensible order of execution.
- Do not include explanations, numbering or markdown.`;

const parseProviderError = (body) => {
  try {
    return JSON.parse(body)?.error || {};
  } catch {
    return {};
  }
};

const buildProviderError = (status, body) => {
  const providerError = parseProviderError(body);
  const code = providerError.code || providerError.type || '';

  let message = 'AI suggestions are unavailable right now. Please add tasks manually.';

  if (status === 429) {
    message =
      'AI suggestions are unavailable: the Groq rate limit was reached. Please try again shortly or add tasks manually.';
  } else if (status === 401 || status === 403) {
    message =
      'AI suggestions are unavailable: the Groq API key was rejected. Please add tasks manually.';
  } else if (code) {
    message = `AI suggestions are unavailable: ${code}. Please add tasks manually.`;
  }

  const error = new Error(message);
  error.status = 502;
  error.details = body;
  return error;
};

const parseTasks = (content) => {
  const cleaned = String(content)
    .trim()
    .replace(/^```(?:json)?/i, '')
    .replace(/```$/, '')
    .trim();

  return JSON.parse(cleaned);
};

const generateTasks = async ({ name, description }) => {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    const error = new Error('GROQ_API_KEY is not configured on the server');
    error.status = 500;
    throw error;
  }

  const response = await fetch(GROQ_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: DEFAULT_MODEL,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content: `Project name: ${name}\nProject description: ${description || 'No description provided.'}`,
        },
      ],
    }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw buildProviderError(response.status, body);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  let parsed;
  try {
    parsed = parseTasks(content);
  } catch {
    const error = new Error('Groq returned an unexpected response');
    error.status = 502;
    throw error;
  }

  if (!Array.isArray(parsed.tasks)) {
    const error = new Error('Groq response did not include a task list');
    error.status = 502;
    throw error;
  }

  return parsed.tasks
    .filter((task) => typeof task === 'string' && task.trim())
    .map((task) => task.trim())
    .slice(0, MAX_TASKS);
};

module.exports = { generateTasks };
