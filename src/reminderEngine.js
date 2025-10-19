const dayjs = require('dayjs');
const solarlunar = require('solarlunar');
const { db } = require('./db/init');
const { sendToUser } = require('./wecomBot');
const { getRecentContext } = require('./contextManager');
const { generateFriendlyReminder } = require('./glmClient');

function createReminder(user_id, delay_seconds, message, trigger_time, event_type = 'custom') {
  return new Promise((resolve, reject) => {
    const triggerTs = trigger_time ? new Date(trigger_time).getTime() : Date.now() + (delay_seconds || 0) * 1000;
    // 去重：相同用户、相同消息、1小时内仅保留一条待发送
    db.get(
      `SELECT id FROM reminders WHERE user_id=? AND message=? AND status='pending' AND ABS(trigger_time-?)<3600*1000`,
      [user_id, message, triggerTs],
      (err, row) => {
        if (err) return reject(err);
        if (row) return resolve(row.id);
        db.run(
          `INSERT INTO reminders(user_id, event_type, trigger_time, message, status) VALUES(?,?,?,?, 'pending')`,
          [user_id, event_type, triggerTs, message],
          function (err2) {
            if (err2) reject(err2); else resolve(this.lastID);
          }
        );
      }
    );
  });
}

async function checkAndSendDueReminders() {
  const now = Date.now();
  const rows = await new Promise((resolve, reject) => {
    db.all(`SELECT * FROM reminders WHERE status='pending' AND trigger_time<=? ORDER BY trigger_time ASC`, [now], (err, rows) => err ? reject(err) : resolve(rows));
  });
  for (const r of rows) {
    try {
      await sendToUser(r.user_id, r.message);
      await new Promise((resolve, reject) => db.run(`UPDATE reminders SET status='sent', sent_at=? WHERE id=?`, [Date.now(), r.id], function (e) { e ? reject(e) : resolve(); }));
    } catch (e) {
      await new Promise((resolve) => db.run(`UPDATE reminders SET status='failed' WHERE id=?`, [r.id], () => resolve()));
    }
  }
}

function detectBehaviorsAndCreateReminders(user_id, text) {
  const cookingKeywords = ['炖牛肉', '炖', '煲汤', '煮', '烤', '焖'];
  if (cookingKeywords.some(k => text.includes(k))) {
    return createReminder(user_id, 30 * 60, '嘿，牛肉差不多炖好了，记得看看火哦～🍲', null, 'cooking');
  }
  return Promise.resolve();
}

function getTodayHolidays() {
  const now = new Date();
  const y = now.getFullYear(), m = now.getMonth() + 1, d = now.getDate();
  // 公历节日
  const solar = {
    '1-1': '元旦快乐',
    '2-14': '情人节快乐',
    '5-1': '劳动节快乐',
    '10-1': '国庆快乐'
  };
  const solarKey = `${m}-${d}`;
  let greet = solar[solarKey];
  // 农历节日
  const lunar = solarlunar.solar2lunar(y, m, d);
  const lunarKey = `${lunar.lMonth}-${lunar.lDay}`;
  const lunarMap = {
    '1-1': '新年快乐',
    '1-15': '元宵节快乐',
    '5-5': '端午安康',
    '8-15': '中秋快乐'
  };
  if (!greet && lunarMap[lunarKey]) greet = lunarMap[lunarKey];
  return greet ? `${greet}～祝你今天心情很好！` : null;
}

async function scheduleDailyHolidayGreeting() {
  const greet = getTodayHolidays();
  if (!greet) return;
  const users = await new Promise((resolve, reject) => db.all('SELECT id FROM users', [], (e, rows) => e ? reject(e) : resolve(rows)));
  const ts = dayjs().hour(9).minute(0).second(0).valueOf();
  for (const u of users) {
    await createReminder(u.id, null, greet + '🎉', ts, 'holiday');
  }
}

async function handleIncomingMessage(user_id, text) {
  await detectBehaviorsAndCreateReminders(user_id, text);
  // 重要任务提醒：Notion 1小时内截止
  db.all(`SELECT title, due_time FROM tasks WHERE status='pending'`, [], async (err, tasks) => {
    if (Array.isArray(tasks)) {
      for (const t of tasks) {
        if (t.due_time && dayjs(t.due_time).diff(dayjs(), 'minute') <= 60) {
          const msg = `你在 Notion 里创建的任务《${t.title}》还有 1 小时截止，要我帮你整理要点吗？`;
          await createReminder(user_id, 0, msg, null, 'task');
        }
      }
    }
  });
  // 上下文 + 事件结合生成更自然的话术
  const ctx = await getRecentContext(user_id, 20);
  try {
    const aiMsg = await generateFriendlyReminder(ctx, `收到用户消息：${text}`);
    await createReminder(user_id, 0, aiMsg, null, 'context');
  } catch (e) {
    await createReminder(user_id, 0, '我在呢～已经记下你的消息啦，有需要随时喊我。', null, 'context');
  }
}

module.exports = { createReminder, checkAndSendDueReminders, handleIncomingMessage, scheduleDailyHolidayGreeting };