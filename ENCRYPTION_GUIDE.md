# 端到端加密使用指南

## 工作原理

1. **用户首次使用时生成密钥**
   - 系统为每个用户生成唯一的64位加密密钥
   - 密钥通过企业微信私密发送给用户
   - 用户需要安全保存此密钥

2. **数据加密存储**
   - 所有对话数据使用用户的密钥加密后存储
   - 服务器只存储加密后的数据
   - 没有密钥无法解密查看内容

3. **数据读取**
   - 用户每次对话时提供密钥（自动）
   - 系统用密钥解密历史上下文
   - AI基于解密的上下文生成回复

## 部署步骤

### 1. 上传新文件到服务器

```bash
# 上传这些文件：
# - src/encryption.js
# - src/db/add-encryption.sql
# - 更新后的 src/server.js
```

### 2. 运行数据库迁移

```bash
cd ~/ai_agent_wecom
sqlite3 src/db/database.sqlite < src/db/add-encryption.sql
```

### 3. 更新代码以使用加密

在 `src/server.js` 的webhook中，替换 `appendContext` 调用为：

```javascript
const { saveEncryptedContext } = require('./encryption');

// 获取用户密钥（从数据库或首次生成）
let userKey = await getUserKey(fromUser); // 需要实现此函数

// 加密存储
await saveEncryptedContext(db, userId, userKey, 'user', content);
// ... AI处理 ...
await saveEncryptedContext(db, userId, userKey, 'assistant', reply);
```

### 4. 重启服务

```bash
pm2 restart wecom-ai
```

## 安全说明

✅ **你无法看到的**：
- 用户的实际对话内容
- 对话历史记录

✅ **你能看到的**：
- 用户ID和时间戳
- 加密后的数据（无法解密）

⚠️ **注意事项**：
- 用户丢失密钥将无法恢复历史对话
- 建议提供密钥导出/备份功能
- 定期提醒用户备份密钥

## 密钥管理方案

### 方案A：存储在企业微信（推荐）
- 密钥存在企业微信应用数据中
- 用户无需手动管理
- 换设备需要重新授权

### 方案B：用户手动保存
- 首次生成时发送给用户
- 用户保存在安全位置
- 每次对话需要提供（可自动）

### 方案C：混合方案
- 密钥加密后存储在服务器
- 使用用户密码解密
- 平衡安全性和便利性
