const cron = require('node-cron');
const { checkAndSendDueReminders, scheduleDailyHolidayGreeting } = require('./reminderEngine');
const { weatherCheckAllUsers } = require('./weatherClient');

// 每分钟检查一次到点提醒
cron.schedule('* * * * *', async () => {
  await checkAndSendDueReminders();
});

// 每30分钟检查一次天气
cron.schedule('*/30 * * * *', async () => {
  await weatherCheckAllUsers();
});

// 每天8:30 发送节日祝福（如果有节日）
cron.schedule('30 8 * * *', async () => {
  await scheduleDailyHolidayGreeting();
});