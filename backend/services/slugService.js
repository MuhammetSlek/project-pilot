const Project = require('../models/projectModel');
const { slugify, MAX_SLUG_LENGTH } = require('../utils/slugify');

// `new` is used by the frontend route /projects/new. A 24-character hex slug
// would be mistaken for a MongoDB _id by the id-or-slug lookup.
const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;
const RESERVED_SLUGS = new Set(['new']);

const isReservedSlug = (value) =>
  RESERVED_SLUGS.has(value) || OBJECT_ID_PATTERN.test(value);

// Appends -2, -3, ... until the slug is free and not reserved.
const nextAvailableSlug = (base, taken) => {
  let candidate = base;
  let suffix = 2;

  while (taken.has(candidate) || isReservedSlug(candidate)) {
    const tail = `-${suffix}`;
    candidate = `${base.slice(0, MAX_SLUG_LENGTH - tail.length).replace(/-+$/, '')}${tail}`;
    suffix += 1;
  }

  // Keep the shared set current when the caller generates several slugs.
  taken.add(candidate);
  return candidate;
};

// Builds a slug from the project name that is unique among this user's current
// and previous slugs. When it is already taken, "-2", "-3", ... is appended.
const uniqueProjectSlug = async (userId, name, excludeId = null) => {
  const base = slugify(name);
  const filter = { user: userId };
  if (excludeId) {
    filter._id = { $ne: excludeId };
  }

  const projects = await Project.find(filter).select('slug slugHistory').lean();
  const taken = new Set();

  // Reserve both current and previous slugs so an old shared link can never
  // start pointing at a different project.
  for (const project of projects) {
    if (project.slug) taken.add(project.slug);
    for (const oldSlug of project.slugHistory || []) taken.add(oldSlug);
  }

  return nextAvailableSlug(base, taken);
};

module.exports = {
  uniqueProjectSlug,
  nextAvailableSlug,
  isReservedSlug,
};
