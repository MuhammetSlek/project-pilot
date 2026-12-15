// One-off migration: add a readable URL slug to projects created before slugs
// existed, then add the per-user unique index. Safe to run more than once.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const { slugify, MAX_SLUG_LENGTH } = require('../utils/slugify');

const uniqueSlug = (base, used) => {
  let candidate = base;
  let suffix = 2;

  while (used.has(candidate)) {
    const tail = `-${suffix}`;
    candidate = `${base.slice(0, MAX_SLUG_LENGTH - tail.length).replace(/-+$/, '')}${tail}`;
    suffix += 1;
  }

  used.add(candidate);
  return candidate;
};

async function backfill() {
  await mongoose.connect(process.env.MONGO_URI);
  const projects = mongoose.connection.collection('projects');
  const docs = await projects.find({}).sort({ createdAt: 1, _id: 1 }).toArray();

  // Existing slugs are reserved so a repeated run never reassigns them.
  const usedByUser = new Map();
  for (const project of docs) {
    const key = project.user.toString();
    if (!usedByUser.has(key)) usedByUser.set(key, new Set());
    if (typeof project.slug === 'string' && project.slug) {
      usedByUser.get(key).add(project.slug);
    }
  }

  let updated = 0;
  for (const project of docs) {
    if (typeof project.slug === 'string' && project.slug) continue;

    const key = project.user.toString();
    const used = usedByUser.get(key);
    const slug = uniqueSlug(slugify(project.name || 'project'), used);

    await projects.updateOne({ _id: project._id }, { $set: { slug } });
    console.log(`Slug for "${project.name}" (${project._id}): ${slug}`);
    updated += 1;
  }

  await projects.createIndex({ user: 1, slug: 1 }, { unique: true, name: 'user_1_slug_1' });
  console.log(`Ensured unique index user_1_slug_1`);
  console.log(`Done. Updated ${updated} project(s).`);
}

backfill()
  .then(() => mongoose.disconnect())
  .catch(async (error) => {
    console.error(error);
    await mongoose.disconnect();
    process.exit(1);
  });
