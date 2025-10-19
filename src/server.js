require('dotenv').config();
const express = require('express');
const cors = require('cors');
const dayjs = require('dayjs');
const path = require('path');

const { ensureMigrations, db } = require('./db/init');
const { appendContext, getRecentContext } = require('./contextManager');
const { handleIncomingMessage, createReminder, checkAndSendDueReminders, scheduleDailyHolidayGreeting } = require('./reminderEngine');
const { sendWeComText } = require('./wecomBot');
const { fetchAndSyncNotionTasks } = require('./notionClient');
const { weatherCheckAllUsers } = require('./weatherClient');
const { sendAppText } = require('./wecomApp');
const multer = require('multer');
const upload = multer({ dest: path.join(__dirname, 'uploads') });
const axios = require('axios');
const { getOrUpload } = require('./qwenFiles');

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;

// 初始化数据库
ensureMigrations().then(async () => {
  // 启动时安排每日节日祝福检查
  await scheduleDailyHolidayGreeting();
  // 启动定时任务（每分钟检查提醒、天气、节日）
  require('./scheduler');
}).catch(console.error);

// 健康检查
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// 获取用户列表
app.get('/api/users', (req, res) => {
  db.all('SELECT * FROM users', [], (err, rows) => {
    if (err) return res.status(500).json({ error: '查询用户失败' });
    res.json(rows);
  });
});

// 创建或更新用户
app.post('/api/users', (req, res) => {
  const { id, name, timezone, preferences, plan_type, city, lat, lon, wecom_webhook, wecom_userid } = req.body;
  const prefs = typeof preferences === 'object' ? JSON.stringify(preferences) : preferences;
  if (id) {
    db.run(
      `UPDATE users SET name=?, timezone=?, preferences=?, plan_type=?, city=?, lat=?, lon=?, wecom_webhook=?, wecom_userid=? WHERE id=?`,
      [name, timezone, prefs, plan_type, city, lat, lon, wecom_webhook, wecom_userid, id],
      function (err) {
        if (err) return res.status(500).json({ error: '更新用户失败' });
        res.json({ updated: this.changes });
      }
    );
  } else {
    db.run(
      `INSERT INTO users(name, timezone, preferences, plan_type, city, lat, lon, wecom_webhook, wecom_userid) VALUES(?,?,?,?,?,?,?,?,?)`,
      [name, timezone, prefs, plan_type, city, lat, lon, wecom_webhook, wecom_userid],
      function (err) {
        if (err) return res.status(500).json({ error: '创建用户失败' });
        res.json({ id: this.lastID });
      }
    );
  }
});

// 提醒列表
app.get('/api/reminders', (req, res) => {
  db.all('SELECT * FROM reminders ORDER BY trigger_time DESC', [], (err, rows) => {
    if (err) return res.status(500).json({ error: '查询提醒失败' });
    res.json(rows);
  });
});

// 创建提醒
app.post('/api/reminders', async (req, res) => {
  const { user_id, delay_seconds, message, trigger_time, event_type } = req.body;
  try {
    const id = await createReminder(user_id, delay_seconds, message, trigger_time, event_type);
    res.json({ id });
  } catch (e) {
    res.status(500).json({ error: '创建提醒失败' });
  }
});

// 手动触发检查到点提醒
app.post('/api/reminders/check', async (req, res) => {
  await checkAndSendDueReminders();
  res.json({ ok: true });
});

// 同步 Notion 任务并返回
app.get('/api/tasks/sync', async (req, res) => {
  try {
    const tasks = await fetchAndSyncNotionTasks();
    res.json({ tasks });
  } catch (e) {
    res.status(500).json({ error: '同步 Notion 任务失败' });
  }
});

// 发送 WeCom 测试消息
app.post('/api/wecom/send', async (req, res) => {
  const { content, webhook, touser } = req.body;
  try {
    const hasAppCreds = !!(process.env.WECHAT_CORP_ID && process.env.WECHAT_AGENT_ID && process.env.WECHAT_SECRET);
    if (hasAppCreds && touser) {
      const { sendAppText } = require('./wecomApp');
      await sendAppText(touser, content);
    } else {
      await sendWeComText(content, webhook);
    }
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: '发送企业微信消息失败' });
  }
});

// WeCom 入站 webhook - GET验证
app.get('/wecom/webhook', (req, res) => {
  const { msg_signature, timestamp, nonce, echostr } = req.query;
  console.log('WeCom verification request:', { msg_signature, timestamp, nonce, echostr });
  
  if (!echostr) {
    return res.status(400).send('Missing echostr');
  }
  
  try {
    const { getSignature } = require('@wecom/crypto');
    const token = process.env.WECOM_TOKEN || 'mytoken123';
    const encodingAESKey = process.env.WECOM_ENCODING_AES_KEY || '';
    
    if (!encodingAESKey) {
      console.log('Warning: WECOM_ENCODING_AES_KEY not set, returning echostr directly');
      return res.send(echostr);
    }
    
    // 验证签名
    const signature = getSignature(token, timestamp, nonce, echostr);
    if (signature !== msg_signature) {
      console.error('Signature verification failed');
      return res.status(403).send('Invalid signature');
    }
    
    // 解密 echostr
    const { decrypt } = require('@wecom/crypto');
    const corpId = process.env.WECHAT_CORP_ID;
    const decrypted = decrypt(encodingAESKey, echostr);
    const message = decrypted.message;
    
    console.log('Verification successful, returning:', message);
    res.send(message);
  } catch (err) {
    console.error('WeCom verification error:', err);
    // 如果解密失败，尝试直接返回
    res.send(echostr);
  }
});

// WeCom 入站 webhook - POST接收消息
app.post('/wecom/webhook', express.text({ type: 'text/xml' }), async (req, res) => {
  try {
    const { msg_signature, timestamp, nonce } = req.query;
    const xmlBody = req.body;
    
    console.log('收到企业微信消息:', { msg_signature, timestamp, nonce, body: xmlBody.substring(0, 200) });

    const xml2js = require('xml2js');
    const parser = new xml2js.Parser({ explicitArray: false });
    const result = await parser.parseStringPromise(xmlBody);
    const encrypt = result.xml.Encrypt;

    const { decrypt, getSignature } = require('@wecom/crypto');
    const token = process.env.WECOM_TOKEN || 'mytoken123';
    const encodingAESKey = process.env.WECOM_ENCODING_AES_KEY;

    const signature = getSignature(token, timestamp, nonce, encrypt);
    if (signature !== msg_signature) {
      console.error('签名验证失败');
      return res.send('success');
    }

    const decrypted = decrypt(encodingAESKey, encrypt);
    const message = decrypted.message;
    const msgData = await parser.parseStringPromise(message);

    const msgType = msgData.xml.MsgType;
    const fromUser = msgData.xml.FromUserName;
    const content = msgData.xml.Content;

    console.log(`收到来自 ${fromUser} 的${msgType}消息: ${content}`);

    if (msgType === 'text' && content) {
      const userId = 1;
      await appendContext(userId, 'user', content);
      
      const QWEN_API_BASE = process.env.QWEN_API_BASE || 'https://dashscope.aliyuncs.com/compatible-mode';
      const QWEN_API_KEY = process.env.QWEN_API_KEY;
      
      const payload = {
        model: 'qwen-long',
        messages: [
          { role: 'system', content: '你是一个智能助手，用中文简洁地回答用户问题。' },
          { role: 'user', content: content }
        ]
      };

      const aiResponse = await axios.post(`${QWEN_API_BASE}/v1/chat/completions`, payload, {
        headers: { Authorization: `Bearer ${QWEN_API_KEY}`, 'Content-Type': 'application/json' }
      });

      const reply = aiResponse.data.choices[0].message.content;
      console.log('AI回复:', reply);

      await appendContext(userId, 'assistant', reply);
      await sendAppText(fromUser, reply);
    }

    res.send('success');
  } catch (error) {
    console.error('处理企业微信消息错误:', error);
    res.send('success');
  }
});

// 天气巡检（示例）
app.post('/api/weather/check', async (req, res) => {
  await weatherCheckAllUsers();
  res.json({ ok: true });
});

// 文件上传到 Qwen，返回 file_id（带缓存）
app.post('/api/files', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ error: '缺少文件' });
    const { path: filePath, originalname } = req.file;
    console.log(`Uploading file: ${originalname} from ${filePath}`);
    const result = await getOrUpload(filePath, originalname);
    // 清理临时文件
    try { require('fs').unlinkSync(filePath); } catch {}
    res.json(result);
  } catch (e) {
    console.error('File upload error:', e.message);
    console.error('Stack:', e.stack);
    if (e.response) {
      console.error('API Response:', e.response.data);
    }
    res.status(500).json({ error: '上传失败', message: e.message });
  }
});

// 携带 file-id 的流式聊天（SSE 转发）
app.post('/api/chat/stream', async (req, res) => {
  const { user_input, file_ids = [], temperature = 0.7, system_hint } = req.body || {};
  const QWEN_API_BASE = process.env.QWEN_API_BASE || 'https://dashscope.aliyuncs.com/compatible-mode';
  const QWEN_API_KEY = process.env.QWEN_API_KEY || '';
  if (!QWEN_API_KEY) return res.status(500).json({ error: '缺少 QWEN_API_KEY' });

  const systemContent = [
    { type: 'text', text: system_hint || '你是一个体贴、会主动提醒并辅助决策的中文助理。' },
    ...file_ids.map(fid => ({ type: 'input_resource', resource_id: fid })),
  ];
  const payload = {
    model: 'qwen-long',
    stream: true,
    temperature,
    messages: [
      { role: 'system', content: systemContent },
      { role: 'user', content: [{ type: 'text', text: user_input || '你好' }] },
    ],
  };

  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');

  try {
    const response = await axios.post(`${QWEN_API_BASE}/v1/chat/completions`, payload, {
      headers: { Authorization: `Bearer ${QWEN_API_KEY}`, 'Content-Type': 'application/json' },
      responseType: 'stream',
      timeout: 0,
    });
    response.data.on('data', (chunk) => {
      const lines = chunk.toString().split('\n').filter(Boolean);
      for (const line of lines) {
        if (line.startsWith('data:')) {
          res.write(line + '\n');
        }
      }
    });
    response.data.on('end', () => res.end());
    response.data.on('error', () => res.end());
  } catch (err) {
    console.error(err?.response?.data || err.message);
    res.end();
  }
});

// 静态资源（生产）
app.use('/', express.static(path.join(__dirname, '..', 'dist')));

app.listen(PORT, () => {
  console.log(`服务已启动：http://localhost:${PORT}`);
});