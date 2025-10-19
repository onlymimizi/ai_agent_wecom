-- 创建加密上下文表
CREATE TABLE IF NOT EXISTS encrypted_context (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL,
  iv TEXT NOT NULL,
  encrypted_data TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY(user_id) REFERENCES users(id)
);

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_encrypted_context_user ON encrypted_context(user_id);

-- 添加用户密钥哈希字段（用于验证，不存储实际密钥）
ALTER TABLE users ADD COLUMN key_hash TEXT;
