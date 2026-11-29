const { client } = require('../config/redis');

const TTL_SECONDS = 60;

// Returns { data, hit }. Falls back to the database if Redis is unavailable.
async function cached(userId, name, fetcher) {
  let key = null;

  if (client.isReady) {
    try {
      const version = (await client.get(`ver:${userId}`)) || '0';
      key = `cache:${userId}:v${version}:${name}`;
      const found = await client.get(key);
      if (found) return { data: JSON.parse(found), hit: true };
    } catch (e) {
      key = null;
      console.error('Cache read failed:', e.message);
    }
  }

  const data = await fetcher();

  if (key && client.isReady) {
    client.set(key, JSON.stringify(data), { EX: TTL_SECONDS }).catch(() => {});
  }
  return { data, hit: false };
}

// Call after any create/update/delete: bumps this user's version
async function invalidate(userId) {
  if (!client.isReady) return;
  try {
    await client.incr(`ver:${userId}`);
  } catch (e) {
    console.error('Cache invalidate failed:', e.message);
  }
}

module.exports = { cached, invalidate };