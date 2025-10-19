// 替换 src/server.js 中的 webhook 部分

// 需要先安装 xml2js
// npm install xml2js

const xml2js = require('xml2js');

// WeCom 入站 webhook - POST接收消息
app.post('/wecom/webhook', express.text({ type: 'text/xml' }), async (req, res) => {
  try {
    const { msg_signature, timestamp, nonce } = req.query;
    const xmlBody = req.body;
    
    console.log('收到企业微信消息:', { msg_signature, timestamp, nonce });
    console.log('消息体:', xmlBody);

    // 解析XML
    const parser = new xml2js.Parser({ explicitArray: false });
    const result = await parser.parseStringPromise(xmlBody);
    const encrypt = result.xml.Encrypt;
    
    console.log('加密内容:', encrypt);

    // 解密消息
    const { decrypt, getSignature } = require('@wecom/crypto');
    const token = process.env.WECOM_TOKEN || 'mytoken123';
    const encodingAESKey = process.env.WECOM_ENCODING_AES_KEY;
    const corpId = process.env.WECHAT_CORP_ID;

    // 验证签名
    const signature = getSignature(token, timestamp, nonce, encrypt);
    if (signature !== msg_signature) {
      console.error('签名验证失败');
      return res.send('success');
    }

    // 解密
    const decrypted = decrypt(encodingAESKey, encrypt);
    const message = decrypted.message;
    
    console.log('解密后的消息:', message);

    // 再次解析解密后的XML
    const msgData = await parser.parseStringPromise(message);
    console.log('消息数据:', JSON.stringify(msgData, null, 2));

    const msgType = msgData.xml.MsgType;
    const fromUser = msgData.xml.FromUserName;
    const content = msgData.xml.Content;
    const toUser = msgData.xml.ToUserName;

    console.log(`收到来自 ${fromUser} 的消息: ${content}`);

    // 如果是文本消息，调用AI处理
    if (msgType === 'text' && content) {
      // 获取或创建用户
      let userId = 1; // 默认用户ID
      
      // 保存上下文
      await appendContext(userId, 'user', content);
      
      // 调用AI生成回复
      const axios = require('axios');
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

      // 保存AI回复到上下文
      await appendContext(userId, 'assistant', reply);

      // 发送回复到企业微信
      const { sendAppText } = require('./wecomApp');
      await sendAppText(fromUser, reply);
    }

    // 返回success
    res.send('success');
    
  } catch (error) {
    console.error('处理企业微信消息错误:', error);
    res.send('success'); // 即使错误也返回success，避免企业微信重试
  }
});
