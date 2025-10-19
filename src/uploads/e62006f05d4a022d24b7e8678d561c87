# 上下文主动提醒 AI 助手（WeCom）

一个面向生产的“上下文感知·主动提醒”AI系统示例，集成 Qwen-Long、Notion、天气、节日（含农历）与企业微信推送。前端采用 React + Vite + TailwindCSS，后端采用 Node.js + Express + SQLite。所有用户可见文案为中文。

## 功能概要
- 主动提醒：
  - 天气变化提醒（Open-Meteo 示例，可扩展到和风天气）
  - Notion 任务到期提醒
  - 节日祝福（公历 + 农历）
  - 上下文/行为识别（如“炖牛肉”30 分钟后提醒）
- 上下文记忆：短期（最近 50 条），长期偏好（存储在用户表）
- 多渠道推送：企业微信自建应用（正式）与机器人 Webhook（演示）
- 支付（演示）：提供微信支付下单与回调处理框架
- 仪表盘：用户/提醒管理、测试、同步 Notion

## 目录结构
```
/src
 ├─ server.js               # Webhook/API 服务
 ├─ scheduler.js            # 定时任务（可选）
├─ qwenClient.js           # Qwen-Long API 封装
 ├─ notionClient.js         # Notion 同步
 ├─ wecomBot.js             # 企业微信消息发送
 ├─ contextManager.js       # 上下文记忆
 ├─ reminderEngine.js       # 触发与去重
 ├─ weatherClient.js        # 天气检查
 ├─ payment.js              # 微信支付（示例）
 ├─ db/
 │   ├─ init.js
 │   ├─ schema.sql
 │   └─ seed.sql
 └─ web/                    # 前端（Vite Root）
     ├─ index.html
     └─ src/
         ├─ App.jsx
         ├─ main.jsx
         └─ components/
```

## 自建应用配置（重要）
- 在企业微信后台创建“自建应用”，获得：WECHAT_CORP_ID、WECHAT_AGENT_ID、WECHAT_SECRET
- 给用户分配可见范围，记录每位用户的企业微信“用户ID”（填入用户 wecom_userid）
- 服务端将优先使用自建应用发送消息；若缺失则回退到 Webhook（仅演示）

## 快速开始
1) 安装依赖
```
npm install
```

2) 配置环境变量
- 复制 `.env.example` 为 `.env`，按需填写：
  - QWEN_API_KEY（必须，Qwen-Long）
  - WECOM_WEBHOOK_URL（可选，可为用户单独配置）
  - NOTION_API_KEY / NOTION_DATABASE_ID（可选）

3) 初始化数据库（可选，首次会自动）
```
npm run db:init
```

4) 启动开发环境（前后端同时）
```
npm run dev
```
- 打开 http://localhost:5173 查看控制台（前端）
- 后端 API 默认 http://localhost:3000

5) 构建前端（生产）
```
npm run build
npm start
```

## API 摘要
- GET `/api/health` 健康检查
- GET `/api/users`、POST `/api/users` 管理用户（支持 `wecom_webhook`、经纬度）
- GET `/api/reminders`、POST `/api/reminders` 添加/查看提醒
- POST `/api/reminders/check` 手动触发检查到点提醒
- GET `/api/tasks/sync` 从 Notion 同步任务
- POST `/api/wecom/send` 发送企业微信文本（支持自建应用：传 touser；或 Webhook：传 webhook）
- POST `/wecom/webhook` 模拟 WeCom 入站消息（用于演示上下文触发）
- POST `/api/files` 上传文件到 Qwen（返回 `file_id`，含去重缓存）
- POST `/api/chat/stream` 携带 `file_id` 发起流式对话（SSE）

## 开发说明
- Qwen-Long：在 `src/qwenClient.js` 中调用，生成更自然的人性化话术。
- 去重策略：相同用户+相同文案+1 小时内仅保留一条待发送。
- 农历：使用 `solarlunar` 计算，内置常见节日示例，可自定义扩展。
- 天气：使用 Open-Meteo（无 Key），根据降水概率生成温馨提醒（每日一次）。
- Notion：若配置了 API 与数据库 ID，会同步任务并在距离截止 ≤ 1 小时时提醒。

## 安全与生产建议
- 企业微信、Notion、Qwen 等密钥请存放在安全的 Secret 管理中。
- 微信支付请按微信支付 V3 文档完成签名、证书与回调验签。
- 数据库存储在 `src/db/database.sqlite`，生产建议迁移到托管数据库并实现备份机制。
- 定时任务可将 `src/scheduler.js` 作为独立进程或由主服务内嵌调度。

## 许可
MIT