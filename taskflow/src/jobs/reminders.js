const cron = require('node-cron');
const Task = require('../models/Task');
const { sendMail, escapeHtml } = require('../utils/mailer');

const TZ = 'Asia/Kolkata';

// Deadlines are saved as midnight UTC of the chosen date,
// so "tomorrow" = the next calendar day in India, as a UTC range.
function tomorrowRange() {
  const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date()); // YYYY-MM-DD
  const today = new Date(`${todayIST}T00:00:00Z`);
  const start = new Date(today.getTime() + 24 * 60 * 60 * 1000);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
}

function buildEmail(task) {
  const due = task.deadline.toISOString().slice(0, 10);
  return `
    <div style="font-family:Arial,sans-serif;max-width:480px;margin:auto;border:1px solid #e5e7eb;border-radius:12px;overflow:hidden">
      <div style="background:linear-gradient(135deg,#6366f1,#ec4899);color:#fff;padding:18px 22px">
        <h2 style="margin:0">⏰ Only 1 day left!</h2>
      </div>
      <div style="padding:22px">
        <p>Hi ${escapeHtml(task.user.name)},</p>
        <p>Your task is due <b>tomorrow (${due})</b>:</p>
        <div style="background:#f8fafc;border-left:4px solid #f59e0b;padding:12px 14px;border-radius:8px">
          <b>${escapeHtml(task.title)}</b>
          ${task.description ? `<br><span style="color:#6b7280">${escapeHtml(task.description)}</span>` : ''}
        </div>
        <p style="color:#6b7280;font-size:13px">Log in to TaskFlow to update or complete it.</p>
      </div>
    </div>`;
}

async function sendDueTomorrowReminders() {
  const { start, end } = tomorrowRange();

  const tasks = await Task.find({
    deadline: { $gte: start, $lt: end },
    status: { $ne: 'completed' },
    reminderSent: { $ne: true },
  }).populate('user', 'name email');

  console.log(`[reminders] ${tasks.length} task(s) due tomorrow`);

  for (const task of tasks) {
    if (!task.user?.email) continue;
    try {
      await sendMail({
        to: task.user.email,
        subject: `⏰ 1 day left: "${task.title}"`,
        html: buildEmail(task),
      });
      task.reminderSent = true;
      await task.save();
      console.log(`[reminders] sent to ${task.user.email}`);
    } catch (e) {
      // reminderSent stays false, so the next run retries
      console.error('[reminders] failed:', e.message);
    }
  }
}

function startReminderJob() {
  // Every hour on the hour, India time
  cron.schedule('0 * * * *', () => {
    sendDueTomorrowReminders().catch((e) => console.error('[reminders] job error:', e.message));
  }, { timezone: TZ });
  console.log('Reminder job scheduled');
}

module.exports = { startReminderJob, sendDueTomorrowReminders };