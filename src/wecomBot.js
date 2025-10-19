const axios = require('axios');
const { db } = require('./db/init');
const { sendAppText } = require('./wecomApp');

async function sendWeComText(content, webhook) {
  const url = webhook || process.env.WECOM_WEBHOOK_URL;
  if (!url) throw new Error('缺少企业微信 Webhook');
  await axios.post(url, { msgtype: 'text', text: { content } }, { timeout: 10000 });
}

async function sendToUser(user_id, content) {
  // 优先走自建应用（需要 wecom_userid 与应用凭据）；否则回退到机器人Webhook
  return new Promise((resolve, reject) => {
    db.get('SELECT wecom_userid, wecom_webhook FROM users WHERE id=?', [user_id], async (err, row) => {
      if (err) return reject(err);
      try {
        const hasAppCreds = !!(process.env.WECHAT_CORP_ID && process.env.WECHAT_AGENT_ID && process.env.WECHAT_SECRET);
        if (hasAppCreds && row?.wecom_userid) {
          await sendAppText(row.wecom_userid, content);
        } else {
          await sendWeComText(content, row?.wecom_webhook);
        }
        resolve();
      } catch (e) { reject(e); }
    });
  });
}

module.exports = { sendWeComText, sendToUser };
