const axios = require('axios');

const CORP_ID = process.env.WECHAT_CORP_ID || '';
const AGENT_ID = process.env.WECHAT_AGENT_ID || '';
const SECRET = process.env.WECHAT_SECRET || '';

let cachedToken = null;
let cachedExpireAt = 0;

async function getAccessToken() {
  if (!CORP_ID || !SECRET) throw new Error('缺少 WECHAT_CORP_ID/WECHAT_SECRET');
  const now = Date.now();
  if (cachedToken && now < cachedExpireAt - 60_000) return cachedToken;
  const url = `https://qyapi.weixin.qq.com/cgi-bin/gettoken?corpid=${encodeURIComponent(CORP_ID)}&corpsecret=${encodeURIComponent(SECRET)}`;
  const { data } = await axios.get(url, { timeout: 10000 });
  if (data.errcode !== 0) throw new Error('获取access_token失败: ' + JSON.stringify(data));
  cachedToken = data.access_token;
  cachedExpireAt = now + (data.expires_in || 7200) * 1000;
  return cachedToken;
}

async function sendAppText(touser, content) {
  if (!AGENT_ID) throw new Error('缺少 WECHAT_AGENT_ID');
  const token = await getAccessToken();
  const url = `https://qyapi.weixin.qq.com/cgi-bin/message/send?access_token=${encodeURIComponent(token)}`;
  const payload = {
    touser, // 多个用 | 分隔
    msgtype: 'text',
    agentid: parseInt(AGENT_ID, 10),
    text: { content },
    safe: 0,
    enable_id_trans: 0,
    enable_duplicate_check: 0
  };
  const { data } = await axios.post(url, payload, { timeout: 10000 });
  if (data.errcode !== 0) throw new Error('发送应用消息失败: ' + JSON.stringify(data));
  return data;
}

module.exports = { getAccessToken, sendAppText };