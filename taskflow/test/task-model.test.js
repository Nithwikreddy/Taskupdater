const assert = require('node:assert/strict');
const test = require('node:test');
const mongoose = require('mongoose');
const Task = require('../src/models/Task');

const createTask = (overrides = {}) => new Task({
  user: new mongoose.Types.ObjectId(),
  title: 'Test task',
  ...overrides,
});

test('defaults task priority to medium', () => {
  assert.equal(createTask().priority, 'medium');
});

for (const priority of ['low', 'medium', 'high']) {
  test(`accepts ${priority} priority`, async () => {
    await createTask({ priority }).validate();
  });
}

test('rejects unsupported priorities', async () => {
  await assert.rejects(createTask({ priority: 'urgent' }).validate(), (error) => {
    assert.equal(error.errors.priority.kind, 'enum');
    return true;
  });
});

test('allows priority to be changed before saving', async () => {
  const task = createTask({ priority: 'low' });
  task.priority = 'high';
  await task.validate();
  assert.equal(task.toObject().priority, 'high');
});
