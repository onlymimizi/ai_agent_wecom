const { Client } = require('@notionhq/client');
const dayjs = require('dayjs');
const { db } = require('./db/init');

const NOTION_API_KEY = process.env.NOTION_API_KEY || '';
const NOTION_DATABASE_ID = process.env.NOTION_DATABASE_ID || '';

async function fetchNotionTasks() {
  if (!NOTION_API_KEY || !NOTION_DATABASE_ID) return [];
  const notion = new Client({ auth: NOTION_API_KEY });
  const result = await notion.databases.query({
    database_id: NOTION_DATABASE_ID
  });
  // 简化任务映射
  return result.results.map(page => {
    const titleProp = page.properties?.Name || page.properties?.name || {};
    const title = titleProp.title?.[0]?.plain_text || '未命名任务';
    const dueProp = page.properties?.Due || page.properties?.due;
    let due_time = null;
    if (dueProp?.date?.start) due_time = dueProp.date.start;
    return {
      notion_id: page.id,
      title,
      due_time
    };
  });
}

async function syncTasksToDB(tasks) {
  return new Promise((resolve, reject) => {
    const stmt = db.prepare(`INSERT INTO tasks(notion_id, title, due_time, status)
      VALUES(?,?,?, COALESCE(status,'pending'))
      ON CONFLICT(notion_id) DO UPDATE SET title=excluded.title, due_time=excluded.due_time`);
    db.serialize(() => {
      tasks.forEach(t => {
        stmt.run([t.notion_id, t.title, t.due_time]);
      });
      stmt.finalize((err) => {
        if (err) reject(err); else resolve();
      });
    });
  });
}

async function fetchAndSyncNotionTasks() {
  const tasks = await fetchNotionTasks();
  if (tasks.length) await syncTasksToDB(tasks);
  return tasks;
}

module.exports = { fetchAndSyncNotionTasks };