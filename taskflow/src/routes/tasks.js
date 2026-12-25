const router = require('express').Router();
const mongoose = require('mongoose');
const auth = require('../middleware/auth');
const Task = require('../models/Task');
const { cached, invalidate } = require('../utils/cache');

router.use(auth);

const priorities = ['low', 'medium', 'high'];

const validId = (req, res, next) => {
  if (!mongoose.isValidObjectId(req.params.id))
    return res.status(400).json({ message: 'Invalid task id' });
  next();
};

// DASHBOARD STATS (cached)
router.get('/stats', async (req, res) => {
  try {
    const { data, hit } = await cached(req.userId, 'stats', async () => {
      const userId = new mongoose.Types.ObjectId(req.userId);
      const [byStatus, overdue] = await Promise.all([
        Task.aggregate([
          { $match: { user: userId } },
          { $group: { _id: '$status', count: { $sum: 1 } } },
        ]),
        Task.countDocuments({
          user: req.userId,
          status: { $ne: 'completed' },
          deadline: { $lt: new Date() },
        }),
      ]);
      const counts = { pending: 0, 'in-progress': 0, completed: 0 };
      byStatus.forEach((s) => { counts[s._id] = s.count; });
      const total = counts.pending + counts['in-progress'] + counts.completed;
      return { total, ...counts, overdue };
    });
    res.set('X-Cache', hit ? 'HIT' : 'MISS');
    res.json(data);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// LIST (cached per filter)
router.get('/', async (req, res) => {
  try {
    const { status, sort } = req.query;
    const allowed = ['pending', 'in-progress', 'completed'];

    const filter = { user: req.userId };
    if (status) {
      if (!allowed.includes(status))
        return res.status(400).json({ message: 'Invalid status filter' });
      filter.status = status;
    }
    const sortBy = sort === 'deadline' ? { deadline: 1 } : { createdAt: -1 };

    const name = `list:${status || 'all'}:${sort === 'deadline' ? 'deadline' : 'new'}`;
    const { data, hit } = await cached(req.userId, name, () =>
      Task.find(filter).sort(sortBy).lean()
    );
    res.set('X-Cache', hit ? 'HIT' : 'MISS');
    res.json(data);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// CREATE
router.post('/', async (req, res) => {
  try {
    const { title, description, deadline, priority } = req.body;
    if (!title) return res.status(400).json({ message: 'Title is required' });
    if (priority !== undefined && !priorities.includes(priority))
      return res.status(400).json({ message: 'Invalid task priority' });
    const task = await Task.create({ user: req.userId, title, description, deadline, priority });
    await invalidate(req.userId);
    res.status(201).json(task);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// READ ONE (not cached)
router.get('/:id', validId, async (req, res) => {
  try {
    const task = await Task.findOne({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    res.json(task);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// UPDATE
router.put('/:id', validId, async (req, res) => {
  try {
    const { title, description, status, deadline, priority } = req.body;
    if (priority !== undefined && !priorities.includes(priority))
      return res.status(400).json({ message: 'Invalid task priority' });
    const update = { title, description, status, deadline, priority };
    Object.keys(update).forEach((k) => update[k] === undefined && delete update[k]);
    if (update.deadline !== undefined) update.reminderSent = false;

    if (update.status === 'completed') update.completedAt = new Date();
    else if (update.status) update.completedAt = null;

    const task = await Task.findOneAndUpdate(
      { _id: req.params.id, user: req.userId },
      update,
      { new: true, runValidators: true }
    );
    if (!task) return res.status(404).json({ message: 'Task not found' });
    await invalidate(req.userId);
    res.json(task);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

// DELETE
router.delete('/:id', validId, async (req, res) => {
  try {
    const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.userId });
    if (!task) return res.status(404).json({ message: 'Task not found' });
    await invalidate(req.userId);
    res.json({ message: 'Task deleted' });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
});

module.exports = router;