// One-off migration: backfill usernames for existing email accounts.
// - Keeps email addresses, password hashes and _id values untouched.
// - Email-based login continues to work with or without this migration.
// - Adds a unique, sparse username index so optional usernames stay unique.
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const mongoose = require('mongoose');

const MAX_LENGTH = 30;
const USERNAME_PATTERN = /^[a-z0-9._-]{3,30}$/;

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

  const withUsername = await users.find({ username: { $type: 'string', $ne: '' } }).toArray();
  const used = new Set(withUsername.map((user) => user.username));

  const legacy = await users
    .find({
      email: { $type: 'string' },
      $or: [
        { username: { $exists: false } },
        { username: null },
        { username: '' },
      ],
    })
    .sort({ createdAt: 1 })
    .toArray();

  for (const user of legacy) {
    const base = baseFromEmail(user.email);
    const username = USERNAME_PATTERN.test(base)
      ? uniqueUsername(base, used)
      : uniqueUsername('user', used);

    // Only add username; email, password and _id stay exactly as they are.
    await users.updateOne({ _id: user._id }, { $set: { username } });
    console.log(`Added username ${username} for ${user.email} (${user._id})`);
  }

  const indexes = await users.indexes().catch(() => []);
  const usernameIndex = indexes.find(
    (index) => index.key && index.key.username === 1 && Object.keys(index.key).length === 1,
  );

  if (
    usernameIndex &&
    (usernameIndex.unique !== true ||
      usernameIndex.sparse !== true ||
      usernameIndex.name !== 'username_1')
  ) {
    await users.dropIndex(usernameIndex.name);
    console.log(`Replaced index ${usernameIndex.name}`);
  }

  await users.createIndex(
    { username: 1 },
    { unique: true, sparse: true, name: 'username_1' },
  );
  console.log('Ensured unique, sparse index username_1');

  const total = await users.countDocuments();
  const withEmail = await users.countDocuments({ email: { $type: 'string' } });
  console.log(
    `Done. ${total} account(s); ${withEmail} have an email; ${legacy.length} username(s) added.`,
  );
}

migrate()
  .then(() => mongoose.disconnect())
  .catch(async (error) => {
    console.error(error);
    await mongoose.disconnect();
    process.exit(1);
  });
