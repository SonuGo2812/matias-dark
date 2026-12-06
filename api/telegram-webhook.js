import { CHAT_TTL_SECONDS, redisCmd } from './_redis.js';

async function sendTg(botToken, payload) {
  return fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).then((r) => r.json());
}

async function getMeta(sessionId) {
  const raw = await redisCmd(['GET', `nexa_meta:${sessionId}`]);
  if (!raw) return { ticket: 'LIVE', name: 'Visitor', contact: '' };
  try {
    return typeof raw === 'string' ? JSON.parse(raw) : raw;
  } catch {
    return { ticket: 'LIVE', name: 'Visitor', contact: '' };
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(200).json({ ok: true, status: 'Telegram webhook active' });
  }

  const update = req.body || {};
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const allowedChatId = process.env.TELEGRAM_CHAT_ID;

  // 1. Handle Inline Button Click: "📜 View History (#C01 • Name)"
  if (update.callback_query) {
    const cq = update.callback_query;
    const chatId = cq.message?.chat?.id;
    const data = cq.data || '';

    if (allowedChatId && String(chatId) !== String(allowedChatId)) {
      return res.status(200).json({ ok: true });
    }

    if (botToken && cq.id) {
      await fetch(`https://api.telegram.org/bot${botToken}/answerCallbackQuery`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ callback_query_id: cq.id }),
      });
    }

    if (data.startsWith('hist:') && botToken && chatId) {
      const sessionId = data.slice(5);
      const [meta, rawMsgs] = await Promise.all([
        getMeta(sessionId),
        redisCmd(['LRANGE', `nexa_chat:${sessionId}`, '-20', '-1']),
      ]);

      const msgs = Array.isArray(rawMsgs)
        ? rawMsgs.map((m) => { try { return typeof m === 'string' ? JSON.parse(m) : m; } catch { return null; } }).filter(Boolean)
        : [];

      const lines = msgs.length
        ? msgs.map((m) => {
            const who = m.sender === 'sonu' ? 'You' : meta.name;
            const time = new Date(m.ts).toLocaleTimeString('en-IN', {
              timeZone: 'Asia/Kolkata',
              hour: '2-digit',
              minute: '2-digit',
            });
            return `${m.sender === 'sonu' ? '🟦' : '🟩'} ${who} (${time}): ${m.text}`;
          })
        : ['No messages found for this session.'];

      const historyText = [
        `📜 Chat History — [#${meta.ticket} • ${meta.name}]`,
        meta.contact ? `📱 ${meta.contact}` : '',
        `──────────────────`,
        ...lines,
        `──────────────────`,
        `↩️ Swipe-reply to any message from ${meta.name} to answer`,
      ].filter(Boolean).join('\n');

      await sendTg(botToken, { chat_id: chatId, text: historyText });
    }

    return res.status(200).json({ ok: true });
  }

  // 2. Handle Sonu's Swipe-Reply Message
  const msg = update.message;
  if (!msg || !msg.text) {
    return res.status(200).json({ ok: true });
  }

  if (allowedChatId && String(msg.chat?.id) !== String(allowedChatId)) {
    return res.status(200).json({ ok: true });
  }

  let sessionId = null;
  if (msg.reply_to_message?.message_id) {
    sessionId = await redisCmd(['GET', `nexa_tgmsg:${msg.reply_to_message.message_id}`]);
    if (!sessionId && msg.reply_to_message.text) {
      const m = msg.reply_to_message.text.match(/Session:\s*(sess_[a-zA-Z0-9_]+)/);
      if (m) sessionId = m[1];
    }
  }

  if (!sessionId) {
    if (botToken && msg.chat?.id) {
      await sendTg(botToken, {
        chat_id: msg.chat.id,
        reply_to_message_id: msg.message_id,
        text: '⚠️ Please swipe-reply directly to a client message so it goes to the right person.',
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

  const [meta] = await Promise.all([
    getMeta(sessionId),
    redisCmd(['RPUSH', `nexa_chat:${sessionId}`, JSON.stringify(replyEntry)]),
    redisCmd(['EXPIRE', `nexa_chat:${sessionId}`, String(CHAT_TTL_SECONDS)]),
  ]);

  if (botToken && msg.chat?.id) {
    await sendTg(botToken, {
      chat_id: msg.chat.id,
      reply_to_message_id: msg.message_id,
      text: `✅ Sent to [#${meta.ticket} • ${meta.name}]`,
    });
  }

  return res.status(200).json({ ok: true });
}
