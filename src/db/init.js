const fs = require('fs');
const path = require('path');
const sqlite3 = require('sqlite3').verbose();

const dbPath = path.join(__dirname, 'database.sqlite');
const schemaPath = path.join(__dirname, 'schema.sql');
const seedPath = path.join(__dirname, 'seed.sql');

const db = new sqlite3.Database(dbPath);

function runSQLFromFile(filePath) {
  const sql = fs.readFileSync(filePath, 'utf-8');
  return new Promise((resolve, reject) => {
    db.exec(sql, (err) => err ? reject(err) : resolve());
  });
}

async function ensureMigrations() {
  const hasUsers = await new Promise(resolve => db.get("SELECT name FROM sqlite_master WHERE type='table' AND name='users'", [], (e, r) => resolve(!!r)));
  if (!hasUsers) {
    await runSQLFromFile(schemaPath);
    await runSQLFromFile(seedPath);
  }
}

if (require.main === module) {
  (async () => {
    const doMigrate = process.argv.includes('--migrate');
    const doSeed = process.argv.includes('--seed');
    if (doMigrate) await runSQLFromFile(schemaPath);
    if (doSeed) await runSQLFromFile(seedPath);
    console.log('数据库初始化完成');
    process.exit(0);
  })();
}

module.exports = { db, ensureMigrations };