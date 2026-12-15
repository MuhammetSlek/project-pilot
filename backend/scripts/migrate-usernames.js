// One-off migration: replace email accounts with username accounts.
// - Deletes the empty throwaway accounts created while testing auth.
// - Derives a username from the email local part for every real account.
// - Keeps _id so projects and existing sessions stay valid.
// - Removes the email field and the old unique email index.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');

const TEST_EMAILS = [
  'cookie-test-1797176075@example.com',
  'cookie-check-1797176112@example.com',
  'cookie-demo@example.com',
  'pr2-check-1797328952@example.com',
];

const MAX_LENGTH = 30;

const baseFromEmail = (email) => {
  const localPart = String(email).split('@')[0];
  let base = localPart
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/[._-]{2,}/g, '-')
    .replace(/^[._-]+|[._-]+$/g, '');

  if (base.length > MAX_LENGTH) {
    base = base.slice(0, MAX_LENGTH).replace(/[._-]+$/g, '');
  }
  if (base.length < 3) {
    base = base ? `user-${base}` : 'user';
  }

  return base;
};

const uniqueUsername = (base, used) => {
  let candidate = base;
  let suffix = 2;

  while (used.has(candidate)) {
    const tail = `-${suffix}`;
    candidate = `${base.slice(0, MAX_LENGTH - tail.length).replace(/[._-]+$/g, '')}${tail}`;
    suffix += 1;
  }

  used.add(candidate);
  return candidate;
};

async function migrate() {
  await mongoose.connect(process.env.MONGO_URI);
  const users = mongoose.connection.collection('users');
  const projects = mongoose.connection.collection('projects');

  // Remove the empty test accounts so they are not migrated.
  for (const email of TEST_EMAILS) {
    const user = await users.findOne({ email });
    if (!user) continue;

    const projectCount = await projects.countDocuments({ user: user._id });
    if (projectCount > 0) {
      console.warn(`Skipped ${email}: account still has ${projectCount} project(s)`);
      continue;
    }

    await users.deleteOne({ _id: user._id });
    console.log(`Deleted test account ${email}`);
  }

  // A leftover unique email index treats every missing email as null, so it
  // must be dropped before the email field is removed from more than one user.
  const indexes = await users.indexes().catch(() => []);
  const emailIndex = indexes.find((index) => index.key && index.key.email === 1);
  if (emailIndex) {
    await users.dropIndex(emailIndex.name);
    console.log(`Dropped index ${emailIndex.name}`);
  }

  const existing = await users.find({ username: { $type: 'string' } }).toArray();
  const used = new Set(existing.map((user) => user.username));

  const legacy = await users
    .find({ email: { $type: 'string' }, $or: [{ username: { $exists: false } }, { username: '' }] })
    .sort({ createdAt: 1 })
    .toArray();

  for (const user of legacy) {
    const username = uniqueUsername(baseFromEmail(user.email), used);
    await users.updateOne(
      { _id: user._id },
      { $set: { username }, $unset: { email: '' } },
    );
    console.log(`Migrated ${user.email} -> ${username} (${user._id})`);
  }

  // Accounts that already have a username should not keep an email either.
  const leftovers = await users.updateMany(
    { email: { $exists: true } },
    { $unset: { email: '' } },
  );
  if (leftovers.modifiedCount > 0) {
    console.log(`Removed leftover email fields from ${leftovers.modifiedCount} account(s)`);
  }

  await users.createIndex({ username: 1 }, { unique: true, name: 'username_1' });
  console.log('Ensured unique index username_1');

  const remaining = await users.find({}, { projection: { username: 1, email: 1 } }).toArray();
  const withEmail = remaining.filter((user) => user.email !== undefined).length;
  console.log(`Done. ${remaining.length} account(s), ${withEmail} still have an email field.`);
}

migrate()
  .then(() => mongoose.disconnect())
  .catch(async (error) => {
    console.error(error);
    await mongoose.disconnect();
    process.exit(1);
  });
