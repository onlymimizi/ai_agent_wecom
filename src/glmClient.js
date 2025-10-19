const axios = require('axios');

const GLM_API_BASE = process.env.GLM_API_BASE || 'https://glm.api';
const GLM_API_KEY = process.env.GLM_API_KEY || '';

async function glmChat(messages, temperature = 0.85, model = 'glm-4-6') {
  if (!GLM_API_KEY) throw new Error('缺少 GLM_API_KEY');
  const url = `${GLM_API_BASE}/v1/chat`;
  const { data } = await axios.post(url, {
    model,
    messages,
    temperature
  }, {
    headers: {
      Authorization: `Bearer ${GLM_API_KEY}`,
      'Content-Type': 'application/json'
    },
    timeout: 15000
  });
  return data;
}

async function generateFriendlyReminder(context, eventDescription) {
  const messages = [
    { role: 'system', content: '你是一个温暖、体贴的中文智能助理。回复要自然、有个性、简短。' },
    { role: 'user', content: `上下文：${context}` },
    { role: 'user', content: `事件：${eventDescription}` }
  ];
  const res = await glmChat(messages, 0.85);
  const text = res?.choices?.[0]?.message?.content || '小提醒：别忘了刚才的事哦～';
  return text;
}

module.exports = { glmChat, generateFriendlyReminder };