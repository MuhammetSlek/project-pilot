// One-off migration: add a readable URL slug to projects created before slugs
// existed, then add the per-user unique index. Safe to run more than once.
// It also repairs slugs that would collide with frontend routes (`new`) or be
// mistaken for MongoDB ids (24 hex characters).
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');
const { slugify } = require('../utils/slugify');
const { nextAvailableSlug, isReservedSlug } = require('../services/slugService');

async function backfill() {
  await mongoose.connect(process.env.MONGO_URI);
  const projects = mongoose.connection.collection('projects');
  const docs = await projects.find({}).sort({ createdAt: 1, _id: 1 }).toArray();

  // Existing slugs and history are reserved so a repeated run never reassigns
  // them or lets an old link point at a different project.
  const usedByUser = new Map();
  for (const project of docs) {
    const key = project.user.toString();
    if (!usedByUser.has(key)) usedByUser.set(key, new Set());
    const used = usedByUser.get(key);

    if (typeof project.slug === 'string' && project.slug) used.add(project.slug);
    for (const oldSlug of project.slugHistory || []) used.add(oldSlug);
  }

  let updated = 0;
  for (const project of docs) {
    const currentSlug = typeof project.slug === 'string' && project.slug ? project.slug : null;
    const needsSlug = !currentSlug || isReservedSlug(currentSlug);

    if (!needsSlug) continue;

    const key = project.user.toString();
    const used = usedByUser.get(key);
    const slug = nextAvailableSlug(slugify(project.name || 'project'), used);

    const update = { $set: { slug } };
    if (currentSlug && currentSlug !== slug) {
      update.$addToSet = { slugHistory: currentSlug };
    }

    await projects.updateOne({ _id: project._id }, update);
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
