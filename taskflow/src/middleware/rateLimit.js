const { client } = require('../config/redis');

module.exports = function rateLimit({ prefix, max, windowSec }) {
  return async (req, res, next) => {
    if (!client.isReady) return next();
    try {
      const key = `rl:${prefix}:${req.ip}`;
      const count = await client.incr(key);
      if (count === 1) await client.expire(key, windowSec);
      if (count > max)
        return res.status(429).json({ message: 'Too many attempts. Try again in a minute.' });
    } catch (e) {
      console.error('Rate limit error:', e.message);
    }
    next();
  };
};