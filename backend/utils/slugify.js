const MAX_SLUG_LENGTH = 60;

// Formats a project name into a readable URL segment: lowercase ASCII words
// separated by single hyphens. Accents are stripped, everything else becomes a
// hyphen, and an empty result falls back to "project".
const slugify = (value) => {
  const slug = String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+/, '')
    .slice(0, MAX_SLUG_LENGTH)
    .replace(/-+$/, '');

  return slug || 'project';
};

module.exports = { slugify, MAX_SLUG_LENGTH };
