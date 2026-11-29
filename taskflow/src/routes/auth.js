const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const auth = require('../middleware/auth');

const rateLimit = require('../middleware/rateLimit');

const sign = (id) =>
  jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '7d' });

const publicUser = (u) => ({
  id: u._id, name: u.name, email: u.email, avatar: u.avatar || '',
});

router.post('/register', async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (await User.findOne({ email }))
      return res.status(400).json({ message: 'Email already registered' });

    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, password: hashed });
    res.status(201).json({ token: sign(user._id), user: publicUser(user) });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

router.post('/login', rateLimit({ prefix: 'login', max: 10, windowSec: 60 }), async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password)))
      return res.status(401).json({ message: 'Invalid credentials' });

    res.json({ token: sign(user._id), user: publicUser(user) });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// Update name and/or profile photo
router.put('/profile', auth, async (req, res) => {
  try {
    const { name, avatar } = req.body;
    const update = {};

    if (name !== undefined) {
      if (typeof name !== 'string' || !name.trim())
        return res.status(400).json({ message: 'Name cannot be empty' });
      update.name = name.trim();
    }

    if (avatar !== undefined) {
      if (typeof avatar !== 'string')
        return res.status(400).json({ message: 'Invalid image' });
      if (avatar && !/^data:image\/(png|jpeg|webp);base64,/.test(avatar))
        return res.status(400).json({ message: 'Only PNG, JPEG or WebP images allowed' });
      if (avatar.length > 500000)
        return res.status(400).json({ message: 'Image too large' });
      update.avatar = avatar;
    }

    const user = await User.findByIdAndUpdate(req.userId, update, { new: true });
    if (!user) return res.status(404).json({ message: 'User not found' });
    res.json(publicUser(user));
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;