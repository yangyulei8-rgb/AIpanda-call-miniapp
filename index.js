const express = require('express');
const app = express();

app.use(express.json());

app.use((req, res, next) => {
  res.header('Access-Control-Allow-Origin', '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }
  next();
});

app.get('/', (req, res) => {
  res.json({ message: '熊猫智汇外呼后端服务运行中' });
});

app.post('/api/call', async (req, res) => {
  const TOKEN = process.env.PANDA_TOKEN;
  const BOT_ID = process.env.PANDA_BOT_ID;
  const WEBHOOK_URL = process.env.WEBHOOK_URL || '';

  if (!TOKEN || !BOT_ID) {
    return res.status(500).json({ success: false, message: '服务器配置错误' });
  }

  const { phone } = req.body;
  const phoneRegex = /^1[3-9]\d{9}$/;
  if (!phone || !phoneRegex.test(phone)) {
    return res.status(400).json({ success: false, message: '手机号格式错误' });
  }

  try {
    const response = await fetch('https://api.ccgpt.net/v1/call/make', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${TOKEN}`
      },
      body: JSON.stringify({
        phone_number: phone,
        bot_id: BOT_ID,
        call_type: 'outbound',
        webhook_url: WEBHOOK_URL,
        custom_data: { source: '微信小程序体验' }
      })
    });

    const data = await response.json();

    if (response.ok && (data.code === 200 || data.code === '200' || data.success === true)) {
      return res.json({
        success: true,
        message: '呼叫已发起，请注意接听来电',
        callId: data.data?.call_id || data.call_id || ''
      });
    } else {
      return res.status(400).json({
        success: false,
        message: data.message || data.msg || '呼叫发起失败，请稍后重试'
      });
    }
  } catch (error) {
    console.error('调用外呼 API 出错:', error);
    return res.status(500).json({
      success: false,
      message: '网络错误，请稍后重试'
    });
  }
});

app.post('/api/webhook', (req, res) => {
  const callbackData = req.body;
  console.log('收到熊猫智汇回调:', JSON.stringify(callbackData, null, 2));
  res.json({ message: '收到' });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`服务器运行在端口 ${PORT}`);
});
