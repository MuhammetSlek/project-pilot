const Project = require('../models/projectModel');
const { slugify, MAX_SLUG_LENGTH } = require('../utils/slugify');

// Builds a slug from the project name that is unique among this user's projects.
// When the slug is already taken, "-2", "-3", ... is appended.
const uniqueProjectSlug = async (userId, name, excludeId = null) => {
  const base = slugify(name);
  const filter = { user: userId };
  if (excludeId) {
    filter._id = { $ne: excludeId };
  }

  const projects = await Project.find(filter).select('slug').lean();
  const taken = new Set(projects.map((project) => project.slug));

  let candidate = base;
  let suffix = 2;

  while (taken.has(candidate)) {
    const tail = `-${suffix}`;
    candidate = `${base.slice(0, MAX_SLUG_LENGTH - tail.length).replace(/-+$/, '')}${tail}`;
    suffix += 1;
  }

  return candidate;
};

module.exports = { uniqueProjectSlug };
