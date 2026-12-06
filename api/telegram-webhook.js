import { CHAT_TTL_SECONDS, redisCmd } from './_redis.js';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(200).json({ ok: true, status: 'Telegram webhook active' });
  }

  const update = req.body || {};
  const msg = update.message;
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const allowedChatId = process.env.TELEGRAM_CHAT_ID;

  if (!msg || !msg.text) {
    return res.status(200).json({ ok: true });
  }

  // Only accept replies from Sonu's authorized Telegram chat
  if (allowedChatId && String(msg.chat?.id) !== String(allowedChatId)) {
    return res.status(200).json({ ok: true });
  }

  let sessionId = null;

  // 1. Primary: Look up sessionId from the Telegram message being replied to
  if (msg.reply_to_message?.message_id) {
    sessionId = await redisCmd(['GET', `nexa_tgmsg:${msg.reply_to_message.message_id}`]);

    // Fallback: parse "Session: sess_..." from replied message text
    if (!sessionId && msg.reply_to_message.text) {
      const m = msg.reply_to_message.text.match(/Session:\s*(sess_[a-zA-Z0-9_]+)/);
      if (m) sessionId = m[1];
    }
  }

  if (!sessionId) {
    if (botToken && msg.chat?.id) {
      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: msg.chat.id,
          reply_to_message_id: msg.message_id,
          text: '⚠️ Please swipe-reply directly to a visitor chat message so I know which visitor to send this to.',
        }),
      });
    }
    return res.status(200).json({ ok: true });
  }

  const replyEntry = {
    id: `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    sender: 'sonu',
    text: msg.text.trim(),
    ts: Date.now(),
  };

  await redisCmd(['RPUSH', `nexa_chat:${sessionId}`, JSON.stringify(replyEntry)]);
  await redisCmd(['EXPIRE', `nexa_chat:${sessionId}`, String(CHAT_TTL_SECONDS)]);

  if (botToken && msg.chat?.id) {
    await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: msg.chat.id,
        reply_to_message_id: msg.message_id,
        text: `✅ Sent to visitor (${sessionId})`,
      }),
    });
  }

  return res.status(200).json({ ok: true });
}
