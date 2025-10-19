const { db } = require('./db/init');

function appendContext(user_id, role, message) {
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT INTO context_memory(user_id, timestamp, role, message) VALUES(?,?,?,?)`,
      [user_id, Date.now(), role, message],
      function (err) {
        if (err) reject(err); else resolve(this.lastID);
      }
    );
  });
}

function getRecentContext(user_id, limit = 50) {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT role, message FROM context_memory WHERE user_id=? ORDER BY timestamp DESC LIMIT ?`,
      [user_id, limit],
      (err, rows) => {
        if (err) reject(err);
        else resolve(rows.reverse().map(r => `${r.role}: ${r.message}`).join('\n'));
      }
    );
  });
}

module.exports = { appendContext, getRecentContext };