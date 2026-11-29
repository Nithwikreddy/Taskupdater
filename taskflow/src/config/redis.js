const { createClient } = require('redis');

const client = createClient({
  url: process.env.REDIS_URL || 'redis://127.0.0.1:6379',
});

client.on('error', (e) => console.error('Redis error:', e.message));
client.on('ready', () => console.log('Redis connected'));

// Not awaited on purpose: if Redis is down, the app still starts
// and simply runs without caching.
function connectRedis() {
  client.connect().catch((e) => console.error('Redis unavailable:', e.message));
}

module.exports = { client, connectRedis };