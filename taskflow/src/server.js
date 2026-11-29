require('dotenv').config({ path: require('path').resolve(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');
const { connectRedis } = require('./config/redis');
const { startReminderJob } = require('./jobs/reminders');

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));
app.use('/api/auth', require('./routes/auth'));
app.use('/api/tasks', require('./routes/tasks'));
connectRedis();



const port = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(process.env.PORT, () =>
    console.log(`Server on port ${process.env.PORT}`)
  );
  startReminderJob();
});