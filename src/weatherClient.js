const axios = require('axios');
const { db } = require('./db/init');
const dayjs = require('dayjs');
const { createReminder } = require('./reminderEngine');

async function getWeather(lat, lon) {
  // 使用 Open-Meteo 示例
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=precipitation,temperature_2m&current=temperature_2m,precipitation`;
  const { data } = await axios.get(url, { timeout: 10000 });
  return data;
}

async function weatherCheckAllUsers() {
  const users = await new Promise((resolve, reject) => db.all('SELECT id, lat, lon, preferences FROM users', [], (e, rows) => e ? reject(e) : resolve(rows)));
  for (const u of users) {
    if (!u.lat || !u.lon) continue;
    try {
      const data = await getWeather(u.lat, u.lon);
      const precip = data?.current?.precipitation || 0;
      if (precip > 0) {
        // 简单防重复：当天只提醒一次
        const start = dayjs().startOf('day').valueOf();
        const row = await new Promise((resolve) => db.get(`SELECT id FROM reminders WHERE user_id=? AND event_type='weather' AND trigger_time>=?`, [u.id, start], (e, r) => resolve(r)));
        if (!row) {
          await createReminder(u.id, 0, '看起来今天可能会下雨，外出记得带伞哦☔️', null, 'weather');
        }
      }
    } catch {}
  }
}

module.exports = { getWeather, weatherCheckAllUsers };