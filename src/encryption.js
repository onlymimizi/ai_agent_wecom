const crypto = require('crypto');

// 生成用户密钥（用户首次使用时）
function generateUserKey() {
  return crypto.randomBytes(32).toString('hex');
}

// 使用用户密钥加密数据
function encryptData(data, userKey) {
  const iv = crypto.randomBytes(16);
  const key = Buffer.from(userKey, 'hex');
  const cipher = crypto.createCipheriv('aes-256-cbc', key, iv);
  
  let encrypted = cipher.update(JSON.stringify(data), 'utf8', 'hex');
  encrypted += cipher.final('hex');
  
  return {
    iv: iv.toString('hex'),
    encrypted: encrypted
  };
}

// 使用用户密钥解密数据
function decryptData(encryptedObj, userKey) {
  const key = Buffer.from(userKey, 'hex');
  const iv = Buffer.from(encryptedObj.iv, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', key, iv);
  
  let decrypted = decipher.update(encryptedObj.encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  
  return JSON.parse(decrypted);
}

// 存储加密的上下文
async function saveEncryptedContext(db, userId, userKey, role, content) {
  const data = { role, content, timestamp: Date.now() };
  const encrypted = encryptData(data, userKey);
  
  return new Promise((resolve, reject) => {
    db.run(
      `INSERT INTO encrypted_context(user_id, iv, encrypted_data) VALUES(?,?,?)`,
      [userId, encrypted.iv, encrypted.encrypted],
      function(err) {
        if (err) reject(err);
        else resolve(this.lastID);
      }
    );
  });
}

// 获取并解密用户上下文
async function getDecryptedContext(db, userId, userKey, limit = 10) {
  return new Promise((resolve, reject) => {
    db.all(
      `SELECT iv, encrypted_data FROM encrypted_context WHERE user_id=? ORDER BY id DESC LIMIT ?`,
      [userId, limit],
      (err, rows) => {
        if (err) return reject(err);
        
        try {
          const decrypted = rows.map(row => {
            return decryptData({
              iv: row.iv,
              encrypted: row.encrypted_data
            }, userKey);
          }).reverse();
          
          resolve(decrypted);
        } catch (e) {
          reject(e);
        }
      }
    );
  });
}

module.exports = {
  generateUserKey,
  encryptData,
  decryptData,
  saveEncryptedContext,
  getDecryptedContext
};
