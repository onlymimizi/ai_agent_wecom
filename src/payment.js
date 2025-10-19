// 微信支付（示例占位）。实际生产需按微信支付V3要求进行签名、证书管理等。
// 这里提供一个模拟下单与回调处理的结构，便于前后端联调演示。
const crypto = require('crypto');

async function createOrder({ user_id, plan, amount }) {
  // 返回一个模拟支付链接或二维码信息
  const order_no = 'ORDER_' + Date.now();
  return {
    order_no,
    code_url: `weixin://wxpay/mock/${order_no}`,
    pay_amount: amount,
    plan
  };
}

async function handlePayCallback(body) {
  // 验签省略（演示）
  const event = JSON.parse(body);
  if (event.event_type === 'TRANSACTION.SUCCESS') {
    // 更新订单状态，开通服务
    return { ok: true };
  }
  return { ok: false };
}

module.exports = { createOrder, handlePayCallback };